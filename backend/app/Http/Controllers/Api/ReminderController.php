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
        $today = Carbon::today();
        $in48h = $today->copy()->addDays(2);

        // Actualiser automatiquement les échéances échues en retard
        Echeance::whereNotIn('statut', ['Payé', 'paye'])
            ->whereDate('date_limite', '<', $today)
            ->update(['statut' => 'En retard']);

        // Base : uniquement les échéances non soldées d'étudiants non archivés,
        // qui sont SOIT en retard (< today) SOIT à payer dans les 48h (today .. today+2j)
        $baseQuery = Echeance::with([
            'echeancier.etudiant.user',
            'echeancier.fraisScolarite',
            'relances',
        ])
        ->whereNotIn('statut', ['Payé', 'paye'])
        ->whereRaw('montant > montant_paye')
        ->whereDate('date_limite', '<=', $in48h)
        ->whereHas('echeancier.etudiant', function ($eq) {
            $eq->where(function ($q) {
                $q->whereNull('statut')->orWhere('statut', '!=', 'archive');
            });
        });

        // Compteurs globaux pour la visualisation
        $nbEnRetard = (clone $baseQuery)->whereDate('date_limite', '<', $today)->count();
        $nbRappel48h = (clone $baseQuery)
            ->whereDate('date_limite', '>=', $today)
            ->whereDate('date_limite', '<=', $in48h)
            ->count();

        $query = clone $baseQuery;

        // Filtre : en_retard | rappel_48h
        $filter = $request->input('filter');
        if ($filter === 'en_retard') {
            $query->whereDate('date_limite', '<', $today);
        } elseif ($filter === 'rappel_48h' || $filter === 'urgent') {
            $query->whereDate('date_limite', '>=', $today)
                  ->whereDate('date_limite', '<=', $in48h);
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
                'stats' => [
                    'en_retard' => $nbEnRetard,
                    'rappel_48h' => $nbRappel48h,
                ],
            ],
        ]);
    }

    /**
     * Envoi d'une relance à un étudiant pour une échéance donnée (uniquement retard ou <= 48h)
     */
    public function send(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'echeance_id' => 'required|exists:echeances,id',
            'canal' => 'nullable|string|in:email,sms,notification,Notification interne',
            'message' => 'required|string|max:1000',
        ]);

        $echeance = Echeance::with('echeancier.etudiant.user')->findOrFail($validated['echeance_id']);

        if (in_array(strtolower((string) $echeance->statut), ['payé', 'paye']) || $echeance->montant_paye >= $echeance->montant) {
            return response()->json([
                'status' => 'error',
                'message' => 'Cette échéance est déjà soldée.',
            ], 422);
        }

        $today = Carbon::today();
        $in48h = $today->copy()->addDays(2);
        $dateLimite = $echeance->date_limite ? Carbon::parse($echeance->date_limite)->startOfDay() : null;

        if (!$dateLimite || $dateLimite->gt($in48h)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Seules les échéances en retard ou arrivant à échéance dans les prochaines 48 heures peuvent être relancées.',
            ], 422);
        }

        $relance = Relance::create([
            'echeance_id' => $echeance->id,
            'canal' => $validated['canal'] ?? 'Notification interne',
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

