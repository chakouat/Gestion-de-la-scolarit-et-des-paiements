<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Formation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class FormationController extends Controller
{
    /**
     * Liste des formations avec filtres et compteurs
     */
    public function index(Request $request): JsonResponse
    {
        $query = Formation::withCount(['niveaux', 'etudiants']);

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('nom', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($statut = $request->input('statut')) {
            if ($statut !== 'all') {
                $query->where('statut', $statut);
            }
        }

        $formations = $query->latest('id')->get();

        return response()->json([
            'status' => 'success',
            'data' => $formations,
        ]);
    }

    /**
     * Création d'une nouvelle formation
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'nom' => 'required|string|max:150|unique:formations,nom',
            'description' => 'nullable|string',
            'statut' => 'nullable|string|in:Active,Inactive',
        ], [
            'nom.required' => 'Le nom de la formation est obligatoire.',
            'nom.unique' => 'Une formation portant ce nom existe déjà.',
        ]);

        $formation = Formation::create([
            'nom' => trim($validated['nom']),
            'description' => $validated['description'] ?? null,
            'statut' => $validated['statut'] ?? 'Active',
        ]);

        $formation->loadCount(['niveaux', 'etudiants']);

        return response()->json([
            'status' => 'success',
            'message' => 'Formation créée avec succès.',
            'data' => $formation,
        ], 201);
    }

    /**
     * Détails d'une formation avec ses niveaux
     */
    public function show(int $id): JsonResponse
    {
        $formation = Formation::with(['niveaux' => function ($q) {
            $q->with('tarif.tranches')->withCount('etudiants');
        }])->withCount(['niveaux', 'etudiants'])->findOrFail($id);

        return response()->json([
            'status' => 'success',
            'data' => $formation,
        ]);
    }

    /**
     * Modification d'une formation
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $formation = Formation::findOrFail($id);

        $validated = $request->validate([
            'nom' => [
                'required',
                'string',
                'max:150',
                Rule::unique('formations', 'nom')->ignore($formation->id),
            ],
            'description' => 'nullable|string',
            'statut' => 'nullable|string|in:Active,Inactive',
        ], [
            'nom.required' => 'Le nom de la formation est obligatoire.',
            'nom.unique' => 'Une autre formation porte déjà ce nom.',
        ]);

        $formation->update([
            'nom' => trim($validated['nom']),
            'description' => $validated['description'] ?? null,
            'statut' => $validated['statut'] ?? $formation->statut,
        ]);

        $formation->loadCount(['niveaux', 'etudiants']);

        return response()->json([
            'status' => 'success',
            'message' => 'Formation modifiée avec succès.',
            'data' => $formation,
        ]);
    }

    /**
     * Activer / Désactiver une formation
     */
    public function toggleStatus(int $id): JsonResponse
    {
        $formation = Formation::findOrFail($id);
        $newStatut = $formation->statut === 'Active' ? 'Inactive' : 'Active';

        $formation->update(['statut' => $newStatut]);
        $formation->loadCount(['niveaux', 'etudiants']);

        return response()->json([
            'status' => 'success',
            'message' => "La formation est maintenant {$newStatut}.",
            'data' => $formation,
        ]);
    }

    /**
     * Récupère la liste des niveaux d'une formation (ex: pour le sélecteur du popup)
     */
    public function niveaux(Request $request, int $id): JsonResponse
    {
        $formation = Formation::findOrFail($id);
        $query = $formation->niveaux()->with('tarif.tranches')->withCount('etudiants');

        if ($request->input('statut') === 'Active') {
            $query->where('statut', 'Active');
        }

        $niveaux = $query->orderBy('nom', 'asc')->get();

        return response()->json([
            'status' => 'success',
            'data' => $niveaux,
        ]);
    }

    /**
     * Suppression d'une formation si aucun étudiant ni niveau n'y est associé
     */
    public function destroy(int $id): JsonResponse
    {
        $formation = Formation::withCount(['etudiants', 'niveaux'])->findOrFail($id);

        if ($formation->etudiants_count > 0) {
            return response()->json([
                'status' => 'error',
                'message' => 'Impossible de supprimer cette formation car des étudiants y sont inscrits. Veuillez plutôt la désactiver.',
            ], 422);
        }

        if ($formation->niveaux_count > 0) {
            return response()->json([
                'status' => 'error',
                'message' => 'Impossible de supprimer cette formation car elle contient des niveaux. Supprimez d\'abord ses niveaux ou désactivez-la.',
            ], 422);
        }

        $formation->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Formation supprimée avec succès.',
        ]);
    }
}

