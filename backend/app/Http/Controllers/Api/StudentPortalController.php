<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StudentPortalController extends Controller
{
    /**
     * Récupère le profil de l'étudiant connecté
     */
    public function profile(Request $request): JsonResponse
    {
        $user = $request->user()->load(['etudiant.formation', 'etudiant.niveauRelation']);
        $etudiant = $user->etudiant;

        if (!$etudiant) {
            return response()->json([
                'status' => 'error',
                'message' => 'Aucun profil étudiant associé à cet utilisateur.',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data' => [
                'user' => [
                    'id' => $user->id,
                    'nom' => $user->nom,
                    'prenom' => $user->prenom,
                    'nom_complet' => $user->nom_complet,
                    'email' => $user->email,
                    'telephone' => $user->telephone,
                    'role' => $user->role,
                ],
                'etudiant' => [
                    'id' => $etudiant->id,
                    'numero_etudiant' => $etudiant->numero_etudiant,
                    'filiere' => $etudiant->formation?->nom ?? $etudiant->filiere,
                    'niveau' => $etudiant->niveauRelation?->nom ?? $etudiant->niveau,
                    'formation' => $etudiant->formation?->nom ?? $etudiant->filiere,
                    'annee_scolaire' => $etudiant->annee_scolaire ?? '2026-2027',
                    'date_naissance' => $etudiant->date_naissance?->format('Y-m-d'),
                    'sexe' => $etudiant->sexe,
                    'telephone' => $etudiant->telephone ?? $user->telephone,
                    'adresse' => $etudiant->adresse,
                    'statut' => $etudiant->statut,
                ],
            ],
        ]);
    }

    /**
     * Vue d'ensemble de la situation financière de l'étudiant connecté
     */
    public function financialOverview(Request $request): JsonResponse
    {
        $etudiant = $request->user()->etudiant;

        if (!$etudiant) {
            return response()->json([
                'status' => 'error',
                'message' => 'Profil étudiant introuvable.',
            ], 404);
        }

        $etudiant->load([
            'formation',
            'niveauRelation',
            'echeanciers.formation',
            'echeanciers.niveau',
            'echeanciers.fraisScolarite',
            'echeanciers.echeances.paiements.recu',
            'echeanciers.echeances.relances',
            'paiements.echeance',
            'paiements.recu',
        ]);

        $totalFrais = (float) $etudiant->echeanciers->sum('montant_total');
        $totalPaye = (float) $etudiant->paiements()->where('statut', 'Validé')->sum('montant');
        $resteAPayer = max(0.00, round($totalFrais - $totalPaye, 2));

        // Aplatir toutes les échéances pour un affichage direct
        $toutesEcheances = $etudiant->echeanciers->flatMap->echeances->sortBy('date_limite')->values();

        $echeancesPayees = $toutesEcheances->filter(fn($e) => in_array($e->statut, ['Payé', 'paye']))->values();
        $echeancesEnRetard = $toutesEcheances->filter(fn($e) => $e->verifierRetard())->values();
        $echeancesEnAttente = $toutesEcheances->filter(fn($e) => !in_array($e->statut, ['Payé', 'paye']) && !$e->verifierRetard())->values();

        return response()->json([
            'status' => 'success',
            'data' => [
                'etudiant_info' => [
                    'numero_etudiant' => $etudiant->numero_etudiant,
                    'formation' => $etudiant->formation?->nom ?? $etudiant->filiere,
                    'niveau' => $etudiant->niveauRelation?->nom ?? $etudiant->niveau,
                    'annee_scolaire' => $etudiant->annee_scolaire ?? '2026-2027',
                    'statut' => $etudiant->statut,
                ],
                'synthese' => [
                    'total_frais' => $totalFrais,
                    'total_paye' => $totalPaye,
                    'reste_a_payer' => $resteAPayer,
                    'nb_echeanciers' => $etudiant->echeanciers->count(),
                    'nb_echeances_total' => $toutesEcheances->count(),
                    'nb_echeances_payees' => $echeancesPayees->count(),
                    'nb_echeances_en_attente' => $echeancesEnAttente->count(),
                    'nb_echeances_en_retard' => $echeancesEnRetard->count(),
                ],
                'echeanciers' => $etudiant->echeanciers->map(function ($ech) {
                    return [
                        'id' => $ech->id,
                        'libelle' => $ech->fraisScolarite?->libelle ?? 'Frais de scolarité',
                        'formation' => $ech->formation?->nom,
                        'niveau' => $ech->niveau?->nom,
                        'annee_scolaire' => $ech->annee_scolaire,
                        'montant_total' => (float) $ech->montant_total,
                        'statut' => $ech->statut,
                        'date_creation' => $ech->date_creation?->format('Y-m-d'),
                        'echeances' => $ech->echeances->sortBy('date_limite')->values()->map(function ($e) {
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
                }),
                'relances' => $toutesEcheances->flatMap->relances->sortByDesc('date_envoi')->values()->map(function ($r) {
                    return [
                        'id' => $r->id,
                        'echeance_id' => $r->echeance_id,
                        'date_envoi' => $r->date_envoi?->format('Y-m-d H:i'),
                        'message' => $r->message,
                        'canal' => $r->canal,
                        'statut' => $r->statut,
                    ];
                }),
                'paiements_recents' => $etudiant->paiements()->latest('date_paiement')->take(5)->get()->map(function ($p) {
                    return [
                        'id' => $p->id,
                        'reference' => $p->reference,
                        'date_paiement' => $p->date_paiement?->format('Y-m-d H:i:s'),
                        'montant' => (float) $p->montant,
                        'mode_paiement' => $p->mode_paiement ?? 'virement',
                        'statut' => $p->statut,
                        'recu_numero' => $p->recu?->numero,
                    ];
                }),
            ],
        ]);
    }

    /**
     * Historique complet des paiements et reçus de l'étudiant
     */
    public function payments(Request $request): JsonResponse
    {
        $etudiant = $request->user()->etudiant;

        if (!$etudiant) {
            return response()->json(['status' => 'error', 'message' => 'Profil étudiant introuvable.'], 404);
        }

        $paiements = $etudiant->paiements()->with([
            'echeance.echeancier.formation',
            'echeance.echeancier.niveau',
            'echeance.echeancier.fraisScolarite',
            'recu',
        ])->latest('date_paiement')->get();

        return response()->json([
            'status' => 'success',
            'data' => $paiements->map(function ($p) use ($etudiant) {
                return [
                    'id' => $p->id,
                    'reference' => $p->reference,
                    'reference_transaction' => $p->reference,
                    'date_paiement' => $p->date_paiement?->format('Y-m-d H:i:s'),
                    'montant' => (float) $p->montant,
                    'mode_paiement' => $p->mode_paiement ?? 'virement',
                    'statut' => $p->statut,
                    'frais_libelle' => $p->echeance?->echeancier?->fraisScolarite?->libelle ?? 'Scolarité',
                    'formation' => $p->echeance?->echeancier?->formation?->nom ?? $etudiant->formation?->nom ?? $etudiant->filiere,
                    'niveau' => $p->echeance?->echeancier?->niveau?->nom ?? $etudiant->niveauRelation?->nom ?? $etudiant->niveau,
                    'annee_scolaire' => $p->echeance?->echeancier?->annee_scolaire ?? $etudiant->annee_scolaire ?? '2026-2027',
                    'echeance_date_limite' => $p->echeance?->date_limite?->format('Y-m-d'),
                    'recu' => $p->recu ? [
                        'id' => $p->recu->id,
                        'numero' => $p->recu->numero,
                        'numero_recu' => $p->recu->numero,
                        'date_generation' => $p->recu->date_generation?->format('Y-m-d'),
                        'chemin_fichier' => $p->recu->chemin_fichier,
                    ] : null,
                ];
            }),
        ]);
    }
}
