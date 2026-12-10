<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\StudentWelcomeMail;
use App\Models\Echeance;
use App\Models\Echeancier;
use App\Models\Etudiant;
use App\Models\Formation;
use App\Models\Niveau;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class StudentController extends Controller
{
    /**
     * Liste des étudiants avec recherche, filtrage et pagination
     */
    public function index(Request $request): JsonResponse
    {
        $query = Etudiant::with(['user', 'formation', 'niveauRelation', 'echeanciers.echeances']);

        // Recherche par nom, prénom, email, matricule, filière ou formation
        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('numero_etudiant', 'like', "%{$search}%")
                  ->orWhere('filiere', 'like', "%{$search}%")
                  ->orWhere('niveau', 'like', "%{$search}%")
                  ->orWhereHas('formation', function ($fq) use ($search) {
                      $fq->where('nom', 'like', "%{$search}%");
                  })
                  ->orWhereHas('niveauRelation', function ($nq) use ($search) {
                      $nq->where('nom', 'like', "%{$search}%");
                  })
                  ->orWhereHas('user', function ($uq) use ($search) {
                      $uq->where('nom', 'like', "%{$search}%")
                         ->orWhere('prenom', 'like', "%{$search}%")
                         ->orWhere('email', 'like', "%{$search}%");
                  });
            });
        }

        // Filtre par formation_id ou filière
        if ($formationId = $request->input('formation_id')) {
            if ($formationId !== 'all') {
                $query->where('formation_id', $formationId);
            }
        } elseif ($filiere = $request->input('filiere')) {
            $query->where('filiere', $filiere);
        }

        // Filtre par niveau_id ou niveau
        if ($niveauId = $request->input('niveau_id')) {
            if ($niveauId !== 'all') {
                $query->where('niveau_id', $niveauId);
            }
        } elseif ($niveau = $request->input('niveau')) {
            $query->where('niveau', $niveau);
        }

        // Filtre par statut : par défaut on exclut les étudiants archivés de la liste principale
        if ($statut = $request->input('statut')) {
            $query->where('statut', $statut);
        } elseif (!$request->boolean('include_archived')) {
            $query->where(function ($q) {
                $q->whereNull('statut')->orWhere('statut', '!=', 'archive');
            });
        }

        $perPage = max(1, min(100, (int) $request->input('per_page', 10)));

        if ($request->input('sort') === 'alphabetical') {
            $query->join('users', 'etudiants.user_id', '=', 'users.id')
                  ->orderBy('users.nom', 'asc')
                  ->orderBy('users.prenom', 'asc')
                  ->select('etudiants.*');
        } else {
            $query->latest('id');
        }

        $etudiants = $query->paginate($perPage);

        // Enrichir chaque étudiant avec le total des frais, payé et reste
        $etudiants->getCollection()->transform(function ($etudiant) {
            $totalFrais = (float) $etudiant->echeanciers->sum('montant_total');
            $totalPaye = (float) $etudiant->paiements()->where('statut', 'Validé')->sum('montant');
            $reste = max(0.00, $totalFrais - $totalPaye);

            $nomFormation = $etudiant->formation?->nom ?? $etudiant->filiere;
            $nomNiveau = $etudiant->niveauRelation?->nom ?? $etudiant->niveau;

            return [
                'id' => $etudiant->id,
                'user_id' => $etudiant->user_id,
                'formation_id' => $etudiant->formation_id,
                'niveau_id' => $etudiant->niveau_id,
                'numero_etudiant' => $etudiant->numero_etudiant,
                'nom' => $etudiant->user?->nom,
                'prenom' => $etudiant->user?->prenom,
                'nom_complet' => $etudiant->user?->nom_complet,
                'email' => $etudiant->user?->email,
                'user' => $etudiant->user,
                'formation_nom' => $nomFormation,
                'niveau_nom' => $nomNiveau,
                'filiere' => $nomFormation,
                'niveau' => $nomNiveau,
                'annee_scolaire' => $etudiant->annee_scolaire ?? '2026-2027',
                'date_naissance' => $etudiant->date_naissance?->format('Y-m-d'),
                'sexe' => $etudiant->sexe,
                'telephone' => $etudiant->telephone,
                'adresse' => $etudiant->adresse,
                'statut' => $etudiant->statut ?? 'actif',
                'is_active' => (bool) $etudiant->user?->is_active,
                'total_frais' => $totalFrais,
                'total_paye' => $totalPaye,
                'reste_a_payer' => $reste,
                'created_at' => $etudiant->created_at?->format('Y-m-d H:i:s'),
            ];
        });

        return response()->json([
            'status' => 'success',
            'data' => $etudiants,
        ]);
    }

    /**
     * Inscription d'un nouvel étudiant par l'administrateur
     * Création automatique du compte avec mot de passe temporaire et envoi d'email ZEN
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'nom' => 'required|string|max:100',
            'prenom' => 'required|string|max:100',
            'email' => 'required|email|max:150|unique:users,email',
            'telephone' => 'nullable|string|max:30',
            'formation_id' => 'nullable|exists:formations,id',
            'niveau_id' => 'nullable|exists:niveaux,id',
            'filiere' => 'nullable|string|max:100',
            'niveau' => 'nullable|string|max:50',
            'annee_scolaire' => 'nullable|string|max:20',
            'numero_etudiant' => 'nullable|string|max:50|unique:etudiants,numero_etudiant',
            'date_naissance' => 'nullable|date',
            'sexe' => 'nullable|string|in:M,F',
            'adresse' => 'nullable|string|max:255',
        ]);

        $formation = null;
        $niveau = null;

        if (!empty($validated['formation_id'])) {
            $formation = Formation::findOrFail($validated['formation_id']);
            if ($formation->statut !== 'Active') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'La formation sélectionnée est inactive.',
                ], 422);
            }
        }

        if (!empty($validated['niveau_id'])) {
            $niveau = Niveau::with('tarif.tranches')->findOrFail($validated['niveau_id']);
            if ($niveau->statut !== 'Active') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Le niveau sélectionné est inactif.',
                ], 422);
            }
            if ($formation && $niveau->formation_id !== $formation->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Le niveau sélectionné n\'appartient pas à la formation choisie.',
                ], 422);
            }
        }

        $filiereNom = $formation ? $formation->nom : ($validated['filiere'] ?? 'Formation générale');
        $niveauNom = $niveau ? $niveau->nom : ($validated['niveau'] ?? 'Niveau standard');

        return DB::transaction(function () use ($validated, $formation, $niveau, $filiereNom, $niveauNom) {
            // 1. Génération automatique d'un mot de passe temporaire sécurisé (ex: Zen@8421abc)
            $tempPassword = 'Zen@' . mt_rand(1000, 9999) . Str::lower(Str::random(3));

            // 2. Génération automatique du matricule si non renseigné
            $matricule = $validated['numero_etudiant'] ?? null;
            if (empty($matricule)) {
                $nextId = (Etudiant::max('id') ?? 0) + 1;
                $matricule = 'ETU-' . date('Y') . '-' . str_pad($nextId, 4, '0', STR_PAD_LEFT);
            }

            // 3. Création automatique du compte utilisateur (role etudiant, actif, avec mot de passe temporaire)
            $activationToken = Str::random(60);
            $user = User::create([
                'nom' => $validated['nom'],
                'prenom' => $validated['prenom'],
                'email' => $validated['email'],
                'telephone' => $validated['telephone'] ?? null,
                'password' => Hash::make($tempPassword),
                'role' => 'etudiant',
                'is_active' => true,
                'must_change_password' => true,
                'activation_token' => $activationToken,
                'activation_expires_at' => now()->addDays(30),
            ]);

            // 4. Création du profil étudiant associé
            $anneeScolaire = $validated['annee_scolaire'] ?? '2026-2027';
            $etudiant = Etudiant::create([
                'user_id' => $user->id,
                'formation_id' => $formation?->id,
                'niveau_id' => $niveau?->id,
                'numero_etudiant' => $matricule,
                'filiere' => $filiereNom,
                'niveau' => $niveauNom,
                'annee_scolaire' => $anneeScolaire,
                'date_naissance' => $validated['date_naissance'] ?? null,
                'sexe' => $validated['sexe'] ?? null,
                'telephone' => $validated['telephone'] ?? null,
                'adresse' => $validated['adresse'] ?? null,
                'statut' => 'actif',
            ]);

            // 5. Envoi automatique de l'email de bienvenue avec les identifiants
            $frontendUrl = rtrim(config('app.frontend_url', 'http://localhost:5173'), '/');
            $loginUrl = $frontendUrl . '/?auto_login=' . urlencode($activationToken) . '&email=' . urlencode($user->email);
            $emailSent = false;
            $emailError = null;
            try {
                Mail::to($user->email)->send(new StudentWelcomeMail(
                    $user,
                    $etudiant,
                    $tempPassword,
                    $loginUrl
                ));
                $emailSent = true;
            } catch (\Throwable $e) {
                $emailError = $e->getMessage();
                Log::warning("Échec de l'envoi de l'email de bienvenue à {$user->email}: " . $emailError);
            }

            return response()->json([
                'status' => 'success',
                'message' => $emailSent
                    ? 'Étudiant ajouté avec succès. Un email contenant ses identifiants lui a été envoyé.'
                    : 'Étudiant ajouté avec succès, mais l\'envoi de l\'email a échoué (vérifiez la configuration SMTP).',
                'data' => [
                    'etudiant' => $etudiant->load(['user', 'formation', 'niveauRelation']),
                    'username' => $user->email,
                    'temp_password' => $tempPassword,
                    'email_sent' => $emailSent,
                    'email_error' => $emailError,
                    'activation_link' => "{$frontendUrl}/activate/{$activationToken}",
                ],
            ], 201);
        });
    }

    /**
     * Consultation du profil détaillé d'un étudiant
     */
    public function show(int $id): JsonResponse
    {
        $etudiant = Etudiant::with([
            'user',
            'formation',
            'niveauRelation.tarif.tranches',
            'echeanciers.fraisScolarite',
            'echeanciers.echeances.paiements',
            'paiements.echeance',
            'paiements.recu',
        ])->findOrFail($id);

        $totalFrais = (float) $etudiant->echeanciers->sum('montant_total');
        $totalPaye = (float) $etudiant->paiements()->where('statut', 'Validé')->sum('montant');

        $nomFormation = $etudiant->formation?->nom ?? $etudiant->filiere;
        $nomNiveau = $etudiant->niveauRelation?->nom ?? $etudiant->niveau;

        return response()->json([
            'status' => 'success',
            'data' => [
                'etudiant' => $etudiant,
                'formation_nom' => $nomFormation,
                'niveau_nom' => $nomNiveau,
                'synthese' => [
                    'total_frais' => $totalFrais,
                    'total_paye' => $totalPaye,
                    'reste_a_payer' => max(0.00, $totalFrais - $totalPaye),
                    'nb_echeanciers' => $etudiant->echeanciers->count(),
                    'nb_paiements' => $etudiant->paiements->count(),
                ],
            ],
        ]);
    }

    /**
     * Modification des informations d'un étudiant
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $etudiant = Etudiant::with('user')->findOrFail($id);
        $user = $etudiant->user;

        $validated = $request->validate([
            'nom' => 'required|string|max:100',
            'prenom' => 'required|string|max:100',
            'email' => ['required', 'email', 'max:150', Rule::unique('users', 'email')->ignore($user->id)],
            'numero_etudiant' => ['required', 'string', 'max:50', Rule::unique('etudiants', 'numero_etudiant')->ignore($etudiant->id)],
            'formation_id' => 'nullable|exists:formations,id',
            'niveau_id' => 'nullable|exists:niveaux,id',
            'filiere' => 'nullable|string|max:100',
            'niveau' => 'nullable|string|max:50',
            'annee_scolaire' => 'nullable|string|max:20',
            'date_naissance' => 'nullable|date',
            'sexe' => 'nullable|string|in:M,F',
            'telephone' => 'nullable|string|max:30',
            'adresse' => 'nullable|string|max:255',
            'statut' => 'nullable|string|in:actif,inactif,suspendu,archive',
        ]);

        $formationId = $validated['formation_id'] ?? $etudiant->formation_id;
        $niveauId = $validated['niveau_id'] ?? $etudiant->niveau_id;
        $formation = null;
        $niveau = null;

        if ($formationId) {
            $formation = Formation::find($formationId);
        }
        if ($niveauId) {
            $niveau = Niveau::find($niveauId);
            if ($formation && $niveau && $niveau->formation_id !== $formation->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Le niveau sélectionné n\'appartient pas à la formation choisie.',
                ], 422);
            }
        }

        $filiereNom = $formation ? $formation->nom : ($validated['filiere'] ?? $etudiant->filiere);
        $niveauNom = $niveau ? $niveau->nom : ($validated['niveau'] ?? $etudiant->niveau);

        DB::transaction(function () use ($etudiant, $user, $validated, $formationId, $niveauId, $filiereNom, $niveauNom) {
            $user->update([
                'nom' => $validated['nom'],
                'prenom' => $validated['prenom'],
                'email' => $validated['email'],
            ]);

            $etudiant->update([
                'formation_id' => $formationId,
                'niveau_id' => $niveauId,
                'numero_etudiant' => $validated['numero_etudiant'],
                'filiere' => $filiereNom,
                'niveau' => $niveauNom,
                'annee_scolaire' => $validated['annee_scolaire'] ?? $etudiant->annee_scolaire,
                'date_naissance' => $validated['date_naissance'] ?? $etudiant->date_naissance,
                'sexe' => $validated['sexe'] ?? $etudiant->sexe,
                'telephone' => $validated['telephone'] ?? $etudiant->telephone,
                'adresse' => $validated['adresse'] ?? $etudiant->adresse,
                'statut' => $validated['statut'] ?? $etudiant->statut,
            ]);
        });

        return response()->json([
            'status' => 'success',
            'message' => 'Informations de l\'étudiant mises à jour avec succès.',
            'data' => $etudiant->fresh(['user', 'formation', 'niveauRelation']),
        ]);
    }

    /**
     * Archiver un étudiant (aucune suppression définitive autorisée)
     */
    public function destroy(int $id): JsonResponse
    {
        $etudiant = Etudiant::with('user')->findOrFail($id);

        $etudiant->update(['statut' => 'archive']);
        if ($etudiant->user) {
            $etudiant->user->update(['is_active' => false]);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Étudiant archivé avec succès. L\'historique est conservé.',
            'data' => [
                'id' => $etudiant->id,
                'statut' => 'archive',
                'is_active' => false,
            ],
        ]);
    }

    /**
     * Archiver / Réactiver un étudiant
     */
    public function toggleStatus(int $id): JsonResponse
    {
        $etudiant = Etudiant::with('user')->findOrFail($id);
        $newStatut = $etudiant->statut === 'actif' ? 'archive' : 'actif';
        $newIsActive = $newStatut === 'actif';

        $etudiant->update(['statut' => $newStatut]);
        if ($etudiant->user) {
            $etudiant->user->update(['is_active' => $newIsActive]);
        }

        return response()->json([
            'status' => 'success',
            'message' => $newStatut === 'archive'
                ? 'L\'étudiant a été archivé avec succès.'
                : 'L\'étudiant a été réactivé avec succès.',
            'data' => [
                'id' => $etudiant->id,
                'statut' => $newStatut,
                'is_active' => $newIsActive,
            ],
        ]);
    }
}
