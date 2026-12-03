<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Authentification d'un utilisateur (Admin ou Étudiant)
     */
    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::with('etudiant')->where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Identifiants invalides. Veuillez réessayer.'],
            ]);
        }

        // Vérification de l'activation du compte
        if ($user->is_active === false) {
            throw ValidationException::withMessages([
                'email' => ['Votre compte n\'a pas encore été activé. Veuillez utiliser le lien d\'activation reçu par e-mail.'],
            ]);
        }

        // Création du token Sanctum
        $token = $user->createToken('zen_auth_token')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Connexion réussie.',
            'access_token' => $token,
            'token_type' => 'Bearer',
            'user' => [
                'id' => $user->id,
                'nom' => $user->nom,
                'prenom' => $user->prenom,
                'nom_complet' => $user->nom_complet,
                'email' => $user->email,
                'role' => $user->role,
                'is_active' => (bool) $user->is_active,
                'etudiant' => $user->etudiant,
            ],
        ]);
    }

    /**
     * Récupération du profil de l'utilisateur connecté
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user()->load('etudiant');

        return response()->json([
            'status' => 'success',
            'user' => [
                'id' => $user->id,
                'nom' => $user->nom,
                'prenom' => $user->prenom,
                'nom_complet' => $user->nom_complet,
                'email' => $user->email,
                'telephone' => $user->telephone,
                'role' => $user->role,
                'is_active' => (bool) $user->is_active,
                'etudiant' => $user->etudiant,
            ],
        ]);
    }

    /**
     * Mise à jour du profil de l'utilisateur connecté
     */
    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'nom' => 'sometimes|string|max:100',
            'prenom' => 'sometimes|string|max:100',
            'telephone' => 'nullable|string|max:25',
            'email' => 'sometimes|email|unique:users,email,' . $user->id,
            'current_password' => 'nullable|string',
            'password' => 'nullable|string|min:8|confirmed',
        ]);

        if (!empty($validated['password'])) {
            if (empty($validated['current_password']) || !Hash::check($validated['current_password'], $user->password)) {
                throw ValidationException::withMessages([
                    'current_password' => ['Le mot de passe actuel est incorrect.'],
                ]);
            }
            $user->password = Hash::make($validated['password']);
        }

        if (isset($validated['nom'])) $user->nom = $validated['nom'];
        if (isset($validated['prenom'])) $user->prenom = $validated['prenom'];
        if (isset($validated['email'])) $user->email = $validated['email'];
        if (array_key_exists('telephone', $validated)) $user->telephone = $validated['telephone'];

        $user->save();

        return response()->json([
            'status' => 'success',
            'message' => 'Profil mis à jour avec succès.',
            'user' => [
                'id' => $user->id,
                'nom' => $user->nom,
                'prenom' => $user->prenom,
                'nom_complet' => $user->nom_complet,
                'email' => $user->email,
                'telephone' => $user->telephone,
                'role' => $user->role,
                'is_active' => (bool) $user->is_active,
                'etudiant' => $user->etudiant,
            ],
        ]);
    }

    /**
     * Déconnexion (révocation du token)
     */
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Déconnexion réussie.',
        ]);
    }

    /**
     * Vérification de la validité d'un jeton d'activation
     */
    public function verifyActivationToken(Request $request): JsonResponse
    {
        $request->validate([
            'token' => 'required|string',
        ]);

        $user = User::where('activation_token', $request->token)
                    ->where('activation_expires_at', '>', now())
                    ->first();

        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Ce lien d\'activation est invalide ou a expiré.',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Jeton d\'activation valide.',
            'data' => [
                'nom_complet' => $user->nom_complet,
                'email' => $user->email,
            ],
        ]);
    }

    /**
     * Activation du compte étudiant et définition du mot de passe
     */
    public function activateAccount(Request $request): JsonResponse
    {
        $request->validate([
            'token' => 'required|string',
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = User::where('activation_token', $request->token)
                    ->where('activation_expires_at', '>', now())
                    ->first();

        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Lien d\'activation invalide ou expiré.',
            ], 422);
        }

        $user->update([
            'password' => Hash::make($request->password),
            'is_active' => true,
            'activation_token' => null,
            'activation_expires_at' => null,
            'email_verified_at' => now(),
        ]);

        // Connexion immédiate de l'étudiant
        $token = $user->createToken('zen_auth_token')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Votre compte étudiant a été activé avec succès. Vous êtes maintenant connecté.',
            'access_token' => $token,
            'token_type' => 'Bearer',
            'user' => [
                'id' => $user->id,
                'nom' => $user->nom,
                'prenom' => $user->prenom,
                'nom_complet' => $user->nom_complet,
                'email' => $user->email,
                'role' => $user->role,
                'is_active' => true,
                'etudiant' => $user->etudiant,
            ],
        ]);
    }
}
