<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Echeance;
use App\Models\Relance;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReminderController extends Controller
{
    /**
     * Liste des échéances à relancer et historique des relances
     */
    public function index(Request $request): JsonResponse
    {
        // 1. Échéances nécessitant une relance (non soldées)
        $query = Echeance::with([
            'echeancier.etudiant.user',
            'echeancier.fraisScolarite',
            'relances',
        ])
        ->where('statut', '!=', 'Payé')
        ->whereRaw('montant > montant_paye');

        // Filtre selon échéance échue ou à venir
        $filter = $request->input('filter');
        $today = Carbon::today();

        if ($filter === 'en_retard') {
            $query->whereDate('date_limite', '<', $today);
        } elseif ($filter === 'a_venir') {
            $query->whereDate('date_limite', '>=', $today);
        }

        // Recherche par étudiant ou référence
        if ($search = $request->input('search')) {
            $query->whereHas('echeancier.etudiant', function ($eq) use ($search) {
                $eq->where('numero_etudiant', 'like', "%{$search}%")
                   ->orWhereHas('user', function ($uq) use ($search) {
                       $uq->where('nom', 'like', "%{$search}%")
                          ->orWhere('prenom', 'like', "%{$search}%")
                          ->orWhereRaw("CONCAT(prenom, ' ', nom) LIKE ?", ["%{$search}%"]);
                   });
            });
        }

        $perPage = max(1, min(100, (int) $request->input('per_page', 10)));
        $echeancesARelancer = $query->orderBy('date_limite', 'asc')->paginate($perPage);

        // 2. Historique des dernières relances envoyées
        $historiqueRelances = Relance::with([
            'echeance.echeancier.etudiant.user',
            'echeance.echeancier.fraisScolarite',
        ])
        ->latest('date_envoi')
        ->take(20)
        ->get();

        return response()->json([
            'status' => 'success',
            'data' => [
                'echeances_a_relancer' => $echeancesARelancer,
                'historique_relances' => $historiqueRelances,
            ],
        ]);
    }

    /**
     * Envoi d'une relance à un étudiant pour une échéance donnée
     */
    public function send(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'echeance_id' => 'required|exists:echeances,id',
            'canal' => 'required|string|in:email,sms,notification,Notification interne',
            'message' => 'required|string|max:1000',
        ]);

        $echeance = Echeance::with('echeancier.etudiant.user')->findOrFail($validated['echeance_id']);

        $relance = Relance::create([
            'echeance_id' => $echeance->id,
            'canal' => $validated['canal'],
            'message' => $validated['message'],
            'date_envoi' => now(),
            'statut' => 'Envoyée',
        ]);

        // Si l'échéance est déjà dépassée, s'assurer que son statut est bien marqué "En retard"
        if ($echeance->date_limite && Carbon::parse($echeance->date_limite)->isPast() && $echeance->statut !== 'Payé') {
            $echeance->statut = 'En retard';
            $echeance->save();
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Notification de relance transmise avec succès à l\'étudiant.',
            'data' => $relance->load('echeance.echeancier.etudiant.user'),
        ], 201);
    }
}
