<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Recu;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReceiptController extends Controller
{
    /**
     * Liste des reçus officiels avec recherche et pagination
     */
    public function index(Request $request): JsonResponse
    {
        $query = Recu::with([
            'paiement.etudiant.user',
            'paiement.etudiant.formation',
            'paiement.etudiant.niveauRelation',
            'paiement.echeance.echeancier.formation',
            'paiement.echeance.echeancier.niveau',
            'paiement.echeance.echeancier.fraisScolarite',
        ]);

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('numero', 'like', "%{$search}%")
                  ->orWhereHas('paiement', function ($pq) use ($search) {
                      $pq->where('reference', 'like', "%{$search}%")
                         ->orWhereHas('etudiant', function ($eq) use ($search) {
                             $eq->where('numero_etudiant', 'like', "%{$search}%")
                                ->orWhereHas('user', function ($uq) use ($search) {
                                    $uq->where('nom', 'like', "%{$search}%")
                                       ->orWhere('prenom', 'like', "%{$search}%")
                                       ->orWhereRaw("CONCAT(prenom, ' ', nom) LIKE ?", ["%{$search}%"]);
                                });
                         });
                  });
            });
        }

        $perPage = max(1, min(100, (int) $request->input('per_page', 15)));
        $receipts = $query->latest('date_generation')->paginate($perPage);

        return response()->json([
            'status' => 'success',
            'data' => $receipts,
        ]);
    }

    /**
     * Détails d'un reçu officiel
     */
    public function show(int $id): JsonResponse
    {
        $recu = Recu::with([
            'paiement.etudiant.user',
            'paiement.etudiant.formation',
            'paiement.etudiant.niveauRelation',
            'paiement.echeance.echeancier.formation',
            'paiement.echeance.echeancier.niveau',
            'paiement.echeance.echeancier.fraisScolarite',
        ])->findOrFail($id);

        return response()->json([
            'status' => 'success',
            'data' => $recu,
        ]);
    }
}

