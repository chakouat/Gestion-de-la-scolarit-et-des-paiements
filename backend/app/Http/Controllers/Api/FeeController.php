<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FraisScolarite;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FeeController extends Controller
{
    /**
     * Liste des frais de scolarité avec filtres
     */
    public function index(Request $request): JsonResponse
    {
        $query = FraisScolarite::with(['formation', 'niveau'])->withCount('echeanciers');

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('libelle', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%")
                  ->orWhereHas('formation', function ($fq) use ($search) {
                      $fq->where('nom', 'like', "%{$search}%");
                  })
                  ->orWhereHas('niveau', function ($nq) use ($search) {
                      $nq->where('nom', 'like', "%{$search}%");
                  });
            });
        }

        if ($formationId = $request->input('formation_id')) {
            $query->where('formation_id', $formationId);
        }

        if ($niveauId = $request->input('niveau_id')) {
            $query->where('niveau_id', $niveauId);
        }

        if ($annee = $request->input('annee_scolaire')) {
            $query->where('annee_scolaire', $annee);
        }

        if ($statut = $request->input('statut')) {
            $query->where('statut', $statut);
        }

        $frais = $query->latest('id')->get();

        return response()->json([
            'status' => 'success',
            'data' => $frais,
        ]);
    }

    /**
     * Récupération automatique des frais par formation, niveau et année scolaire
     */
    public function byFormationAndNiveau(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'formation_id' => 'required|exists:formations,id',
            'niveau_id' => 'required|exists:niveaux,id',
            'annee_scolaire' => 'nullable|string',
        ]);

        $query = FraisScolarite::with(['formation', 'niveau'])
            ->where('formation_id', $validated['formation_id'])
            ->where('niveau_id', $validated['niveau_id'])
            ->where('statut', 'actif');

        if (!empty($validated['annee_scolaire'])) {
            $query->where(function ($q) use ($validated) {
                $q->where('annee_scolaire', $validated['annee_scolaire'])
                  ->orWhereNull('annee_scolaire');
            });
        }

        $fraisList = $query->get();
        $total = (float) $fraisList->sum('montant');

        return response()->json([
            'status' => 'success',
            'data' => [
                'frais' => $fraisList,
                'total_montant' => $total,
                'nb_frais' => $fraisList->count(),
            ],
        ]);
    }

    /**
     * Création d'un nouveau type de frais rattaché à une formation et un niveau
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'libelle' => 'required|string|max:150',
            'montant' => 'required|numeric|min:0.01',
            'formation_id' => 'nullable|exists:formations,id',
            'niveau_id' => 'nullable|exists:niveaux,id',
            'annee_scolaire' => 'nullable|string|max:20',
            'description' => 'nullable|string|max:1000',
            'statut' => 'nullable|string|in:actif,inactif',
        ]);

        $frais = FraisScolarite::create([
            'formation_id' => $validated['formation_id'] ?? null,
            'niveau_id' => $validated['niveau_id'] ?? null,
            'libelle' => $validated['libelle'],
            'montant' => $validated['montant'],
            'annee_scolaire' => $validated['annee_scolaire'] ?? '2026-2027',
            'description' => $validated['description'] ?? null,
            'statut' => $validated['statut'] ?? 'actif',
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Frais créé avec succès.',
            'data' => $frais->load(['formation', 'niveau']),
        ], 201);
    }

    /**
     * Détails d'un frais
     */
    public function show(int $id): JsonResponse
    {
        $frais = FraisScolarite::with(['formation', 'niveau', 'echeanciers.etudiant.user'])->findOrFail($id);

        return response()->json([
            'status' => 'success',
            'data' => $frais,
        ]);
    }

    /**
     * Mise à jour d'un frais
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $frais = FraisScolarite::findOrFail($id);

        $validated = $request->validate([
            'libelle' => 'required|string|max:150',
            'montant' => 'required|numeric|min:0.01',
            'formation_id' => 'nullable|exists:formations,id',
            'niveau_id' => 'nullable|exists:niveaux,id',
            'annee_scolaire' => 'nullable|string|max:20',
            'description' => 'nullable|string|max:1000',
            'statut' => 'nullable|string|in:actif,inactif',
        ]);

        $frais->update($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Frais mis à jour avec succès.',
            'data' => $frais->load(['formation', 'niveau']),
        ]);
    }

    /**
     * Suppression d'un frais (si non utilisé dans un échéancier)
     */
    public function destroy(int $id): JsonResponse
    {
        $frais = FraisScolarite::withCount('echeanciers')->findOrFail($id);

        if ($frais->echeanciers_count > 0) {
            return response()->json([
                'status' => 'error',
                'message' => 'Impossible de supprimer ce frais : il est déjà utilisé dans un ou plusieurs échéanciers.',
            ], 422);
        }

        $frais->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Frais supprimé avec succès.',
        ]);
    }
}
