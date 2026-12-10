<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\ResetPasswordMail;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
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
            $msg = ($user->etudiant?->statut === 'archive')
                ? 'Ce compte étudiant est archivé ou désactivé. Veuillez contacter l\'administration.'
                : 'Votre compte n\'a pas encore été activé. Veuillez utiliser le lien d\'activation reçu par e-mail.';
            throw ValidationException::withMessages([
                'email' => [$msg],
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
     * Connexion directe à usage unique via le lien reçu par e-mail (Magic Link)
     */
    public function autoLogin(Request $request): JsonResponse
    {
        $request->validate([
            'token' => 'required|string',
        ]);

        $user = User::with('etudiant')
            ->where('activation_token', $request->token)
            ->where('activation_expires_at', '>', now())
            ->first();

        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Ce lien de connexion directe est invalide, expiré ou a déjà été utilisé.',
            ], 422);
        }

        if ($user->is_active === false) {
            return response()->json([
                'status' => 'error',
                'message' => 'Ce compte est archivé ou désactivé. Veuillez contacter l\'administration.',
            ], 422);
        }

        // Invalidation du jeton à usage unique
        $user->update([
            'activation_token' => null,
            'activation_expires_at' => null,
            'email_verified_at' => $user->email_verified_at ?? now(),
        ]);

        $token = $user->createToken('zen_auth_token')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Connexion directe réussie.',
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

    /**
     * Envoi du lien de réinitialisation de mot de passe par e-mail (SMTP)
     */
    public function forgotPassword(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|email',
        ]);

        $email = strtolower(trim($request->email));
        $user = User::where('email', $email)->first();

        if ($user) {
            $token = Str::random(64);

            DB::table('password_reset_tokens')->updateOrInsert(
                ['email' => $user->email],
                [
                    'token' => Hash::make($token),
                    'created_at' => now(),
                ]
            );

            $frontendUrl = rtrim(config('app.frontend_url', 'http://localhost:5173'), '/');
            $resetUrl = $frontendUrl . '/?reset_token=' . urlencode($token) . '&email=' . urlencode($user->email);

            try {
                Mail::to($user->email)->send(new ResetPasswordMail($user, $resetUrl));
            } catch (\Throwable $e) {
                Log::error("Échec envoi email réinitialisation pour {$user->email}: " . $e->getMessage());

                return response()->json([
                    'status' => 'error',
                    'message' => 'Impossible d\'envoyer l\'e-mail pour le moment. Vérifiez la configuration SMTP.',
                ], 500);
            }
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Si cette adresse est associée à un compte, un e-mail de réinitialisation a été envoyé.',
        ]);
    }

    /**
     * Vérification d'un jeton de réinitialisation de mot de passe
     */
    public function verifyResetToken(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|email',
            'token' => 'required|string',
        ]);

        $record = $this->findValidResetRecord($request->email, $request->token);

        if (!$record) {
            return response()->json([
                'status' => 'error',
                'message' => 'Ce lien de réinitialisation est invalide ou a expiré.',
            ], 422);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Lien de réinitialisation valide.',
        ]);
    }

    /**
     * Réinitialisation effective du mot de passe
     */
    public function resetPassword(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|email',
            'token' => 'required|string',
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $email = strtolower(trim($request->email));
        $record = $this->findValidResetRecord($email, $request->token);

        if (!$record) {
            return response()->json([
                'status' => 'error',
                'message' => 'Ce lien de réinitialisation est invalide ou a expiré.',
            ], 422);
        }

        $user = User::where('email', $email)->first();

        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Aucun compte associé à cette adresse e-mail.',
            ], 404);
        }

        $user->update([
            'password' => Hash::make($request->password),
        ]);

        DB::table('password_reset_tokens')->where('email', $email)->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Votre mot de passe a été réinitialisé avec succès.',
        ]);
    }

    /**
     * Vérifie qu'un token de réinitialisation existe, correspond et date de moins de 60 minutes.
     */
    private function findValidResetRecord(string $email, string $token): ?object
    {
        $normalizedEmail = strtolower(trim($email));
        $record = DB::table('password_reset_tokens')
            ->where('email', $normalizedEmail)
            ->first();

        if (!$record || !$record->created_at) {
            return null;
        }

        if (now()->diffInMinutes($record->created_at) > 60) {
            return null;
        }

        if (!Hash::check($token, $record->token)) {
            return null;
        }

        return $record;
    }
}
