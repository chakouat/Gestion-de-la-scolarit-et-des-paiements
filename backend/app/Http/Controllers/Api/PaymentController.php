<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Echeance;
use App\Models\Paiement;
use App\Models\Recu;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PaymentController extends Controller
{
    /**
     * Liste des paiements avec recherche et filtres
     */
    public function index(Request $request): JsonResponse
    {
        $query = Paiement::with([
            'etudiant.user',
            'etudiant.formation',
            'etudiant.niveauRelation',
            'echeance.echeancier.formation',
            'echeance.echeancier.niveau',
            'echeance.echeancier.fraisScolarite',
            'recu',
        ]);

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('reference', 'like', "%{$search}%")
                  ->orWhereHas('etudiant', function ($eq) use ($search) {
                      $eq->where('numero_etudiant', 'like', "%{$search}%")
                         ->orWhereHas('user', function ($uq) use ($search) {
                             $uq->where('nom', 'like', "%{$search}%")
                                ->orWhere('prenom', 'like', "%{$search}%");
                         });
                  });
            });
        }

        if ($mode = $request->input('mode_paiement')) {
            $query->where('mode_paiement', $mode);
        }

        if ($etudiantId = $request->input('etudiant_id')) {
            $query->where('etudiant_id', $etudiantId);
        }

        if ($dateDebut = $request->input('date_debut')) {
            $query->whereDate('date_paiement', '>=', $dateDebut);
        }

        if ($dateFin = $request->input('date_fin')) {
            $query->whereDate('date_paiement', '<=', $dateFin);
        }

        $perPage = max(1, min(100, (int) $request->input('per_page', 10)));
        $paiements = $query->latest('date_paiement')->paginate($perPage);

        $paiements->getCollection()->transform(function ($p) {
            $nomFormation = $p->echeance?->echeancier?->formation?->nom ?? $p->etudiant?->formation?->nom ?? $p->etudiant?->filiere;
            $nomNiveau = $p->echeance?->echeancier?->niveau?->nom ?? $p->etudiant?->niveauRelation?->nom ?? $p->etudiant?->niveau;
            $nomAnnee = $p->echeance?->echeancier?->annee_scolaire ?? $p->etudiant?->annee_scolaire ?? '2026-2027';

            return [
                'id' => $p->id,
                'reference' => $p->reference,
                'date_paiement' => $p->date_paiement?->format('Y-m-d H:i:s'),
                'montant' => (float) $p->montant,
                'mode_paiement' => $p->mode_paiement ?? 'virement',
                'statut' => $p->statut,
                'note' => $p->note,
                'etudiant_id' => $p->etudiant_id,
                'etudiant_nom' => $p->etudiant?->user?->nom_complet,
                'numero_etudiant' => $p->etudiant?->numero_etudiant,
                'filiere' => $nomFormation,
                'formation' => $nomFormation,
                'niveau' => $nomNiveau,
                'annee_scolaire' => $nomAnnee,
                'etudiant_email' => $p->etudiant?->user?->email,
                'etudiant_telephone' => $p->etudiant?->telephone ?? $p->etudiant?->user?->telephone,
                'echeance_id' => $p->echeance_id,
                'echeance_date_limite' => $p->echeance?->date_limite?->format('Y-m-d'),
                'frais_libelle' => $p->echeance?->echeancier?->fraisScolarite?->libelle ?? 'Frais de scolarité',
                'recu_numero' => $p->recu?->numero,
            ];
        });

        return response()->json([
            'status' => 'success',
            'data' => $paiements,
        ]);
    }

    /**
     * Enregistrement sécurisé d'un paiement avec déduction et mise à jour de statut
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'echeance_id' => 'required|exists:echeances,id',
            'montant' => 'required|numeric|min:0.01',
            'mode_paiement' => 'required|string|in:virement,cheque,especes,en_ligne',
            'date_paiement' => 'nullable|date',
            'reference' => 'nullable|string|max:100|unique:paiements,reference',
            'note' => 'nullable|string|max:500',
        ]);

        return DB::transaction(function () use ($validated, $request) {
            // Verrouiller l'échéance pour éviter tout accès concurrent ou double paiement
            $echeance = Echeance::with('echeancier.etudiant')->lockForUpdate()->findOrFail($validated['echeance_id']);
            $etudiant = $echeance->echeancier->etudiant;

            $montantAPayer = round((float) $validated['montant'], 2);
            $montantTranche = round((float) $echeance->montant, 2);

            // Règle 1 : Vérifier que l'échéance n'est pas déjà totalement soldée
            if ($echeance->statut === 'Payé' || (float) $echeance->montant_paye >= $montantTranche) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Cette tranche est déjà intégralement payée.',
                ], 422);
            }

            // Règle Fondamentale : Aucun paiement partiel autorisé dans Nexoria.
            // Chaque tranche doit obligatoirement être réglée intégralement en un seul paiement.
            if (abs($montantAPayer - $montantTranche) > 0.01) {
                return response()->json([
                    'status' => 'error',
                    'message' => "Le paiement partiel n'est pas autorisé. Chaque tranche doit être réglée intégralement (Montant exact exigé : {$montantTranche} MAD).",
                    'montant_exige' => $montantTranche,
                ], 422);
            }

            // Génération de la référence unique
            $ref = $validated['reference'] ?? ('PAY-' . now()->format('Ymd') . '-' . strtoupper(Str::random(6)));

            // 1. Création de l'enregistrement de paiement
            $datePaiement = !empty($validated['date_paiement']) ? Carbon::parse($validated['date_paiement']) : now();

            $paiement = Paiement::create([
                'etudiant_id' => $etudiant->id,
                'echeance_id' => $echeance->id,
                'date_paiement' => $datePaiement,
                'montant' => $montantAPayer,
                'mode_paiement' => $validated['mode_paiement'],
                'reference' => $ref,
                'statut' => 'Validé',
                'note' => $validated['note'] ?? null,
            ]);

            // 2. Mise à jour de l'échéance
            $nouveauMontantPaye = round((float) $echeance->montant_paye + $montantAPayer, 2);
            $echeance->montant_paye = $nouveauMontantPaye;
            $echeance->mettreAJourStatut();

            // 3. Mise à jour du statut global de l'échéancier
            $echeance->echeancier->mettreAJourStatut();

            // 4. Génération automatique du reçu officiel
            $numeroRecu = 'REC-' . now()->format('Ymd') . '-' . sprintf('%04d', $paiement->id);
            $recu = Recu::create([
                'paiement_id' => $paiement->id,
                'numero' => $numeroRecu,
                'date_generation' => now(),
                'chemin_fichier' => "receipts/{$numeroRecu}.pdf",
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Paiement enregistré avec succès.',
                'data' => [
                    'paiement' => $paiement->load(['etudiant.user', 'recu']),
                    'echeance' => [
                        'id' => $echeance->id,
                        'montant' => (float) $echeance->montant,
                        'montant_paye' => (float) $echeance->montant_paye,
                        'reste_a_payer' => $echeance->reste_a_payer,
                        'statut' => $echeance->statut,
                    ],
                    'recu' => $recu,
                ],
            ], 201);
        });
    }

    /**
     * Détails d'un paiement
     */
    public function show(int $id): JsonResponse
    {
        $paiement = Paiement::with([
            'etudiant.user',
            'etudiant.formation',
            'etudiant.niveauRelation',
            'echeance.echeancier.formation',
            'echeance.echeancier.niveau',
            'echeance.echeancier.fraisScolarite',
            'recu',
        ])->findOrFail($id);

        return response()->json([
            'status' => 'success',
            'data' => $paiement,
        ]);
    }
}
