<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AccountController extends Controller
{
    /**
     * Liste des comptes utilisateurs avec filtres et pagination
     */
    public function index(Request $request): JsonResponse
    {
        $query = User::query();

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('nom', 'like', "%{$search}%")
                  ->orWhere('prenom', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('telephone', 'like', "%{$search}%")
                  ->orWhereRaw("CONCAT(prenom, ' ', nom) LIKE ?", ["%{$search}%"]);
            });
        }

        if ($role = $request->input('role')) {
            $query->where('role', $role);
        }

        if ($request->has('is_active') && $request->input('is_active') !== null) {
            $isActive = filter_var($request->input('is_active'), FILTER_VALIDATE_BOOLEAN);
            $query->where('is_active', $isActive);
        }

        $perPage = max(1, min(100, (int) $request->input('per_page', 10)));
        $users = $query->latest('id')->paginate($perPage);

        return response()->json([
            'status' => 'success',
            'data' => $users,
        ]);
    }

    /**
     * Création d'un nouvel utilisateur par l'admin
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'nom' => 'required|string|max:100',
            'prenom' => 'required|string|max:100',
            'email' => 'required|email|unique:users,email',
            'telephone' => 'nullable|string|max:30',
            'role' => 'required|string|in:administrateur,comptable,secretaire,etudiant',
            'password' => 'required|string|min:8',
            'is_active' => 'boolean',
        ]);

        $user = User::create([
            'nom' => $validated['nom'],
            'prenom' => $validated['prenom'],
            'email' => $validated['email'],
            'telephone' => $validated['telephone'] ?? null,
            'role' => $validated['role'],
            'password' => Hash::make($validated['password']),
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Compte créé avec succès.',
            'data' => $user,
        ], 201);
    }

    /**
     * Activation / Désactivation d'un compte utilisateur
     */
    public function toggleStatus(Request $request, int $id): JsonResponse
    {
        $user = User::findOrFail($id);

        // Empêcher l'administrateur connecté de désactiver son propre compte
        if ($request->user() && $request->user()->id === $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Vous ne pouvez pas désactiver votre propre compte administrateur.',
            ], 422);
        }

        $user->is_active = !$user->is_active;
        $user->save();

        $action = $user->is_active ? 'activé' : 'désactivé';

        return response()->json([
            'status' => 'success',
            'message' => "Le compte de {$user->nom_complet} a été {$action}.",
            'data' => $user,
        ]);
    }

    /**
     * Réinitialisation manuelle du mot de passe par l'admin
     */
    public function resetPassword(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'new_password' => 'required|string|min:8',
        ]);

        $user = User::findOrFail($id);
        $user->password = Hash::make($validated['new_password']);
        $user->save();

        return response()->json([
            'status' => 'success',
            'message' => "Le mot de passe de {$user->nom_complet} a été réinitialisé avec succès.",
        ]);
    }

    /**
     * Génération ou régénération d'un lien d'activation de compte
     */
    public function resendActivation(int $id): JsonResponse
    {
        $user = User::findOrFail($id);

        $token = Str::random(60);
        $user->activation_token = $token;
        $user->activation_expires_at = now()->addDays(7);
        $user->save();

        $appUrl = config('app.frontend_url', 'http://localhost:5173');
        $activationUrl = "{$appUrl}/activer-compte?token={$token}";

        return response()->json([
            'status' => 'success',
            'message' => "Lien d'activation généré avec succès.",
            'data' => [
                'token' => $token,
                'activation_url' => $activationUrl,
            ],
        ]);
    }
}
