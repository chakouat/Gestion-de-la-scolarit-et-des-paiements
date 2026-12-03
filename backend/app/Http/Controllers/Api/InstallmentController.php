<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Echeance;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InstallmentController extends Controller
{
    /**
     * Liste globale des échéances avec filtres et recherche
     */
    public function index(Request $request): JsonResponse
    {
        $query = Echeance::with(['echeancier.etudiant.user', 'echeancier.fraisScolarite', 'paiements']);

        // Filtre par statut (en_attente, paye, en_retard)
        if ($statut = $request->input('statut')) {
            if ($statut === 'en_retard') {
                $query->where(function ($q) {
                    $q->where('statut', 'En retard')
                      ->orWhere(function ($sq) {
                          $sq->whereNotIn('statut', ['Payé', 'paye'])
                             ->where('date_limite', '<', now()->startOfDay());
                      });
                });
            } elseif ($statut === 'paye') {
                $query->whereIn('statut', ['Payé', 'paye']);
            } elseif ($statut === 'en_attente') {
                $query->whereIn('statut', ['En attente', 'Non payé', 'en_attente'])
                      ->where('date_limite', '>=', now()->startOfDay());
            } else {
                $query->where('statut', $statut);
            }
        }

        // Filtre par étudiant spécifique
        if ($etudiantId = $request->input('etudiant_id')) {
            $query->whereHas('echeancier', function ($eq) use ($etudiantId) {
                $eq->where('etudiant_id', $etudiantId);
            });
        }

        // Recherche par nom, prénom ou matricule
        if ($search = $request->input('search')) {
            $query->whereHas('echeancier.etudiant', function ($eq) use ($search) {
                $eq->where('numero_etudiant', 'like', "%{$search}%")
                   ->orWhereHas('user', function ($uq) use ($search) {
                       $uq->where('nom', 'like', "%{$search}%")
                          ->orWhere('prenom', 'like', "%{$search}%");
                   });
            });
        }

        // Échéances urgentes uniquement (dans les 7 prochains jours)
        if ($request->boolean('urgentes')) {
            $query->whereNotIn('statut', ['Payé', 'paye'])
                  ->whereBetween('date_limite', [now()->startOfDay(), now()->addDays(7)->endOfDay()]);
        }

        $perPage = max(1, min(100, (int) $request->input('per_page', 10)));
        $echeances = $query->orderBy('date_limite', 'asc')->paginate($perPage);

        // Transformer et actualiser les statuts si la date est dépassée
        $echeances->getCollection()->transform(function ($echeance) {
            $isLate = $echeance->verifierRetard();
            if ($isLate && $echeance->statut !== 'En retard') {
                $echeance->update(['statut' => 'En retard']);
            }

            return [
                'id' => $echeance->id,
                'echeancier_id' => $echeance->echeancier_id,
                'etudiant_id' => $echeance->echeancier?->etudiant_id,
                'etudiant_nom' => $echeance->echeancier?->etudiant?->user?->nom_complet,
                'numero_etudiant' => $echeance->echeancier?->etudiant?->numero_etudiant,
                'filiere' => $echeance->echeancier?->etudiant?->filiere,
                'frais_libelle' => $echeance->echeancier?->fraisScolarite?->libelle ?? 'Scolarité',
                'date_limite' => $echeance->date_limite?->format('Y-m-d'),
                'montant' => (float) $echeance->montant,
                'montant_paye' => (float) $echeance->montant_paye,
                'reste_a_payer' => $echeance->reste_a_payer,
                'statut' => $echeance->statut,
                'is_late' => $isLate,
                'is_urgent' => !$isLate && !in_array($echeance->statut, ['Payé', 'paye']) && $echeance->date_limite <= now()->addDays(7),
                'nb_paiements' => $echeance->paiements->count(),
            ];
        });

        return response()->json([
            'status' => 'success',
            'data' => $echeances,
        ]);
    }

    /**
     * Détails d'une échéance
     */
    public function show(int $id): JsonResponse
    {
        $echeance = Echeance::with([
            'echeancier.etudiant.user',
            'echeancier.fraisScolarite',
            'paiements.recu',
            'relances',
        ])->findOrFail($id);

        return response()->json([
            'status' => 'success',
            'data' => [
                'echeance' => $echeance,
                'reste_a_payer' => $echeance->reste_a_payer,
                'is_late' => $echeance->verifierRetard(),
            ],
        ]);
    }
}
