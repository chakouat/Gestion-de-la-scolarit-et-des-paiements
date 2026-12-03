<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Echeance;
use App\Models\Echeancier;
use App\Models\Etudiant;
use App\Models\FraisScolarite;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ScheduleController extends Controller
{
    /**
     * Liste des échéanciers avec filtres
     */
    public function index(Request $request): JsonResponse
    {
        $query = Echeancier::with([
            'etudiant.user',
            'formation',
            'niveau',
            'fraisScolarite',
            'echeances.paiements',
        ]);

        if ($etudiantId = $request->input('etudiant_id')) {
            $query->where('etudiant_id', $etudiantId);
        }

        if ($formationId = $request->input('formation_id')) {
            $query->where('formation_id', $formationId);
        }

        if ($niveauId = $request->input('niveau_id')) {
            $query->where('niveau_id', $niveauId);
        }

        if ($statut = $request->input('statut')) {
            $query->where('statut', $statut);
        }

        if ($search = $request->input('search')) {
            $query->whereHas('etudiant', function ($eq) use ($search) {
                $eq->where('numero_etudiant', 'like', "%{$search}%")
                   ->orWhereHas('user', function ($uq) use ($search) {
                       $uq->where('nom', 'like', "%{$search}%")
                          ->orWhere('prenom', 'like', "%{$search}%")
                          ->orWhereRaw("CONCAT(prenom, ' ', nom) LIKE ?", ["%{$search}%"]);
                   });
            });
        }

        $perPage = max(1, min(100, (int) $request->input('per_page', 10)));
        $echeanciers = $query->latest('id')->paginate($perPage);

        // Actualiser et enrichir chaque échéancier
        $echeanciers->getCollection()->transform(function ($echeancier) {
            $totalPaye = (float) $echeancier->echeances->sum('montant_paye');
            $reste = max(0.00, round((float) $echeancier->montant_total - $totalPaye, 2));

            // Actualiser les statuts d'échéances si en retard
            foreach ($echeancier->echeances as $echeance) {
                if ($echeance->verifierRetard() && $echeance->statut !== 'En retard') {
                    $echeance->update(['statut' => 'En retard']);
                }
            }

            return [
                'id' => $echeancier->id,
                'etudiant_id' => $echeancier->etudiant_id,
                'etudiant_nom' => $echeancier->etudiant?->user?->nom_complet,
                'numero_etudiant' => $echeancier->etudiant?->numero_etudiant,
                'formation_nom' => $echeancier->formation?->nom ?? $echeancier->etudiant?->formation?->nom ?? $echeancier->etudiant?->filiere,
                'niveau_nom' => $echeancier->niveau?->nom ?? $echeancier->etudiant?->niveauRelation?->nom ?? $echeancier->etudiant?->niveau,
                'annee_scolaire' => $echeancier->annee_scolaire ?? $echeancier->etudiant?->annee_scolaire ?? '2026-2027',
                'details_frais' => $echeancier->details_frais ?? [],
                'frais_libelle' => $echeancier->fraisScolarite?->libelle ?? 'Frais consolidés de niveau',
                'date_creation' => $echeancier->date_creation?->format('Y-m-d'),
                'montant_total' => (float) $echeancier->montant_total,
                'montant_paye' => $totalPaye,
                'reste_a_payer' => $reste,
                'statut' => $echeancier->statut,
                'nb_echeances' => $echeancier->echeances->count(),
                'echeances' => $echeancier->echeances->sortBy('date_limite')->values()->map(function ($e) {
                    return [
                        'id' => $e->id,
                        'date_limite' => $e->date_limite?->format('Y-m-d'),
                        'montant' => (float) $e->montant,
                        'montant_paye' => (float) $e->montant_paye,
                        'reste_a_payer' => $e->reste_a_payer,
                        'statut' => $e->statut,
                        'is_late' => $e->verifierRetard(),
                    ];
                }),
            ];
        });

        return response()->json([
            'status' => 'success',
            'data' => $echeanciers,
        ]);
    }

    /**
     * Préparation automatique d'un échéancier pour un étudiant :
     * Récupère sa formation, son niveau et tous les frais configurés correspondants.
     */
    public function prepareStudent(Request $request): JsonResponse
    {
        $request->validate([
            'etudiant_id' => 'required|exists:etudiants,id',
        ]);

        $etudiant = Etudiant::with(['user', 'formation', 'niveauRelation'])->findOrFail($request->etudiant_id);

        $formation = $etudiant->formation;
        $niveau = $etudiant->niveauRelation;
        $annee = $etudiant->annee_scolaire ?? '2026-2027';

        if (!$formation || !$niveau) {
            return response()->json([
                'status' => 'error',
                'message' => "L'étudiant {$etudiant->user?->nom_complet} n'est associé à aucune formation ou niveau valide. Veuillez d'abord mettre à jour son inscription.",
            ], 422);
        }

        // Vérifier si un échéancier existe déjà pour cet étudiant et cette année
        $existing = Echeancier::where('etudiant_id', $etudiant->id)
            ->where(function ($q) use ($annee) {
                $q->where('annee_scolaire', $annee)->orWhereNull('annee_scolaire');
            })
            ->first();

        // Récupérer tous les frais actifs pour cette formation et ce niveau
        $fraisQuery = FraisScolarite::where('formation_id', $formation->id)
            ->where('niveau_id', $niveau->id)
            ->where('statut', 'actif');

        $fraisList = $fraisQuery->get();

        if ($fraisList->isEmpty()) {
            return response()->json([
                'status' => 'error',
                'message' => "Aucun frais n'a été configuré pour la formation '{$formation->nom}' et le niveau '{$niveau->nom}' dans la page Frais. Veuillez d'abord ajouter les frais correspondants avant de générer l'échéancier.",
                'data' => [
                    'etudiant' => [
                        'id' => $etudiant->id,
                        'nom_complet' => $etudiant->user?->nom_complet,
                        'numero_etudiant' => $etudiant->numero_etudiant,
                    ],
                    'formation' => ['id' => $formation->id, 'nom' => $formation->nom],
                    'niveau' => ['id' => $niveau->id, 'nom' => $niveau->nom],
                    'annee_scolaire' => $annee,
                    'frais' => [],
                    'total_montant' => 0.00,
                    'has_existing' => (bool) $existing,
                    'existing_id' => $existing?->id,
                ],
            ], 422);
        }

        $totalMontant = (float) $fraisList->sum('montant');

        return response()->json([
            'status' => 'success',
            'data' => [
                'etudiant' => [
                    'id' => $etudiant->id,
                    'nom_complet' => $etudiant->user?->nom_complet,
                    'numero_etudiant' => $etudiant->numero_etudiant,
                    'email' => $etudiant->user?->email,
                ],
                'formation' => [
                    'id' => $formation->id,
                    'nom' => $formation->nom,
                ],
                'niveau' => [
                    'id' => $niveau->id,
                    'nom' => $niveau->nom,
                ],
                'annee_scolaire' => $annee,
                'frais' => $fraisList->map(fn($f) => [
                    'id' => $f->id,
                    'libelle' => $f->libelle,
                    'montant' => (float) $f->montant,
                    'description' => $f->description,
                ]),
                'total_montant' => $totalMontant,
                'nb_frais' => $fraisList->count(),
                'has_existing' => (bool) $existing,
                'existing_id' => $existing?->id,
            ],
        ]);
    }

    /**
     * Création d'un échéancier avec génération automatique ou personnalisée des tranches
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'etudiant_id' => 'required|exists:etudiants,id',
            'formation_id' => 'nullable|exists:formations,id',
            'niveau_id' => 'nullable|exists:niveaux,id',
            'annee_scolaire' => 'nullable|string|max:20',
            'montant_total' => 'required|numeric|min:1',
            'frais_scolarite_id' => 'nullable|exists:frais_scolarite,id',
            // Option 1 : Liste détaillée des tranches transmise par le wizard
            'tranches' => 'nullable|array|min:1|max:12',
            'tranches.*.montant' => 'required_with:tranches|numeric|min:0.01',
            'tranches.*.date_limite' => 'required_with:tranches|date',
            // Option 2 : Génération par périodicité (rétro-compatibilité)
            'nombre_tranches' => 'nullable|integer|min:1|max:12',
            'date_debut' => 'nullable|date',
            'periodicite' => 'nullable|string|in:mensuel,trimestriel,semestriel,annuel',
        ]);

        $etudiant = Etudiant::with(['formation', 'niveauRelation'])->findOrFail($validated['etudiant_id']);
        $formationId = $validated['formation_id'] ?? $etudiant->formation_id;
        $niveauId = $validated['niveau_id'] ?? $etudiant->niveau_id;
        $annee = $validated['annee_scolaire'] ?? $etudiant->annee_scolaire ?? '2026-2027';

        // Règle : Empêcher la création en double d'un échéancier pour la même inscription et année
        $existing = Echeancier::where('etudiant_id', $etudiant->id)
            ->where(function ($q) use ($annee) {
                $q->where('annee_scolaire', $annee)->orWhereNull('annee_scolaire');
            })
            ->first();

        if ($existing) {
            return response()->json([
                'status' => 'error',
                'message' => "Un échéancier a déjà été généré pour cet étudiant au titre de l'année scolaire {$annee} (Échéancier #{$existing->id}).",
                'existing_id' => $existing->id,
            ], 422);
        }

        // Récupérer l'instantané des frais configurés pour conserver l'historique
        $fraisConfigures = FraisScolarite::where('formation_id', $formationId)
            ->where('niveau_id', $niveauId)
            ->where('statut', 'actif')
            ->get();

        $snapshotFrais = $fraisConfigures->map(fn($f) => [
            'id' => $f->id,
            'libelle' => $f->libelle,
            'montant' => (float) $f->montant,
        ])->toArray();

        $montantTotal = round((float) $validated['montant_total'], 2);

        return DB::transaction(function () use ($validated, $etudiant, $formationId, $niveauId, $annee, $snapshotFrais, $montantTotal) {
            $echeancier = Echeancier::create([
                'etudiant_id' => $etudiant->id,
                'formation_id' => $formationId,
                'niveau_id' => $niveauId,
                'frais_scolarite_id' => $validated['frais_scolarite_id'] ?? null,
                'date_creation' => now(),
                'montant_total' => $montantTotal,
                'annee_scolaire' => $annee,
                'details_frais' => $snapshotFrais,
                'statut' => 'En attente',
            ]);

            // Mode 1 : Tranches configurées manuellement ou ajustées par l'administrateur
            if (!empty($validated['tranches'])) {
                $tranches = $validated['tranches'];
                $sommeTranches = round(array_sum(array_column($tranches, 'montant')), 2);

                if (abs($sommeTranches - $montantTotal) > 0.01) {
                    throw new \InvalidArgumentException("La somme des montants des tranches ({$sommeTranches} MAD) doit être rigoureusement égale au montant total ({$montantTotal} MAD).");
                }

                // Vérifier la cohérence chronologique
                $dates = array_column($tranches, 'date_limite');
                for ($k = 0; $k < count($dates) - 1; $k++) {
                    if (Carbon::parse($dates[$k])->gt(Carbon::parse($dates[$k + 1]))) {
                        throw new \InvalidArgumentException("Les dates d'échéances doivent être chronologiquement cohérentes (échéance " . ($k + 1) . " postérieure à l'échéance " . ($k + 2) . ").");
                    }
                }

                foreach ($tranches as $tranche) {
                    $dateLimite = Carbon::parse($tranche['date_limite']);
                    $statutInitial = $dateLimite->lt(now()->startOfDay()) ? 'En retard' : 'En attente';

                    Echeance::create([
                        'echeancier_id' => $echeancier->id,
                        'date_limite' => $dateLimite->format('Y-m-d'),
                        'montant' => round((float) $tranche['montant'], 2),
                        'montant_paye' => 0.00,
                        'statut' => $statutInitial,
                    ]);
                }
            } else {
                // Mode 2 : Génération automatique équilibrée par périodicité
                $nbTranches = (int) ($validated['nombre_tranches'] ?? 1);
                $dateDebut = !empty($validated['date_debut']) ? Carbon::parse($validated['date_debut']) : now();
                $periodicite = $validated['periodicite'] ?? 'mensuel';

                $montantBase = round($montantTotal / $nbTranches, 2);
                $diff = round($montantTotal - ($montantBase * $nbTranches), 2);

                for ($i = 0; $i < $nbTranches; $i++) {
                    $montantTranche = ($i === 0) ? ($montantBase + $diff) : $montantBase;
                    $dateLimite = clone $dateDebut;

                    if ($i > 0) {
                        if ($periodicite === 'mensuel') {
                            $dateLimite->addMonths($i);
                        } elseif ($periodicite === 'trimestriel') {
                            $dateLimite->addMonths($i * 3);
                        } elseif ($periodicite === 'semestriel') {
                            $dateLimite->addMonths($i * 6);
                        } elseif ($periodicite === 'annuel') {
                            $dateLimite->addYears($i);
                        }
                    }

                    $statutInitial = $dateLimite->lt(now()->startOfDay()) ? 'En retard' : 'En attente';

                    Echeance::create([
                        'echeancier_id' => $echeancier->id,
                        'date_limite' => $dateLimite->format('Y-m-d'),
                        'montant' => $montantTranche,
                        'montant_paye' => 0.00,
                        'statut' => $statutInitial,
                    ]);
                }
            }

            return response()->json([
                'status' => 'success',
                'message' => "Échéancier généré avec succès avec l'ensemble des frais associés.",
                'data' => $echeancier->load(['etudiant.user', 'formation', 'niveau', 'echeances']),
            ], 201);
        });
    }

    /**
     * Consultation des détails d'un échéancier
     */
    public function show(int $id): JsonResponse
    {
        $echeancier = Echeancier::with([
            'etudiant.user',
            'formation',
            'niveau',
            'fraisScolarite',
            'echeances.paiements.recu',
        ])->findOrFail($id);

        $totalPaye = (float) $echeancier->echeances->sum('montant_paye');

        return response()->json([
            'status' => 'success',
            'data' => [
                'echeancier' => $echeancier,
                'synthese' => [
                    'montant_total' => (float) $echeancier->montant_total,
                    'montant_paye' => $totalPaye,
                    'reste_a_payer' => max(0.00, round((float) $echeancier->montant_total - $totalPaye, 2)),
                ],
            ],
        ]);
    }

    /**
     * Suppression d'un échéancier (uniquement si aucun paiement n'y est rattaché)
     */
    public function destroy(int $id): JsonResponse
    {
        $echeancier = Echeancier::with('echeances.paiements')->findOrFail($id);

        $hasPayments = $echeancier->echeances->some(fn($e) => $e->paiements->isNotEmpty());
        if ($hasPayments) {
            return response()->json([
                'status' => 'error',
                'message' => 'Impossible de supprimer cet échéancier : des paiements y sont déjà rattachés.',
            ], 422);
        }

        $echeancier->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Échéancier et échéances associées supprimés avec succès.',
        ]);
    }
}
