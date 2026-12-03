<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Formation;
use App\Models\Niveau;
use App\Models\NiveauTarif;
use App\Models\NiveauTranche;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class NiveauController extends Controller
{
    /**
     * Liste des niveaux avec formation, tarif et nombre d'étudiants
     */
    public function index(Request $request): JsonResponse
    {
        $query = Niveau::with(['formation', 'tarif.tranches'])
                       ->withCount('etudiants');

        if ($formationId = $request->input('formation_id')) {
            if ($formationId !== 'all') {
                $query->where('formation_id', $formationId);
            }
        }

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('nom', 'like', "%{$search}%")
                  ->orWhereHas('formation', function ($sub) use ($search) {
                      $sub->where('nom', 'like', "%{$search}%");
                  });
            });
        }

        if ($statut = $request->input('statut')) {
            if ($statut !== 'all') {
                $query->where('statut', $statut);
            }
        }

        $niveaux = $query->latest('id')->get();

        return response()->json([
            'status' => 'success',
            'data' => $niveaux,
        ]);
    }

    /**
     * Création d'un niveau avec sa configuration tarifaire (optionnelle ou obligatoire)
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'formation_id' => 'required|exists:formations,id',
            'nom' => [
                'required',
                'string',
                'max:100',
                Rule::unique('niveaux')->where(function ($q) use ($request) {
                    return $q->where('formation_id', $request->input('formation_id'));
                }),
            ],
            'statut' => 'nullable|string|in:Active,Inactive',

            // Configuration des frais (tarif)
            'tarif' => 'nullable|array',
            'tarif.montant_total' => 'nullable|numeric|min:0',
            'tarif.type_paiement' => 'nullable|string|in:une_fois,tranches',
            'tarif.nombre_tranches' => 'nullable|integer|min:1|max:12',
            'tarif.annee_scolaire' => 'nullable|string|max:50',
            'tarif.tranches' => 'nullable|array',
            'tarif.tranches.*.numero_tranche' => 'required_with:tarif.tranches|integer|min:1',
            'tarif.tranches.*.montant' => 'required_with:tarif.tranches|numeric|min:0',
            'tarif.tranches.*.date_echeance' => 'nullable|date',
        ], [
            'nom.required' => 'Le nom du niveau est obligatoire.',
            'nom.unique' => 'Ce niveau existe déjà pour cette formation.',
            'formation_id.required' => 'La formation associée est obligatoire.',
            'formation_id.exists' => 'La formation sélectionnée est introuvable.',
        ]);

        // Validation de cohérence des tranches par rapport au montant total
        if (!empty($validated['tarif']['montant_total'])) {
            $montantTotal = (float) $validated['tarif']['montant_total'];
            $tranches = $validated['tarif']['tranches'] ?? [];

            if (!empty($tranches)) {
                $sommeTranches = array_sum(array_column($tranches, 'montant'));
                if (abs($sommeTranches - $montantTotal) > 0.05) {
                    return response()->json([
                        'status' => 'error',
                        'message' => "La somme des tranches (" . number_format($sommeTranches, 2, ',', ' ') . " MAD) doit correspondre exactement au montant total (" . number_format($montantTotal, 2, ',', ' ') . " MAD).",
                    ], 422);
                }
            }
        }

        $niveau = DB::transaction(function () use ($validated) {
            $niveau = Niveau::create([
                'formation_id' => $validated['formation_id'],
                'nom' => trim($validated['nom']),
                'statut' => $validated['statut'] ?? 'Active',
            ]);

            if (isset($validated['tarif']) && isset($validated['tarif']['montant_total'])) {
                $typePaiement = $validated['tarif']['type_paiement'] ?? 'une_fois';
                $nombreTranches = $typePaiement === 'une_fois' ? 1 : ($validated['tarif']['nombre_tranches'] ?? 1);

                $tarif = NiveauTarif::create([
                    'niveau_id' => $niveau->id,
                    'montant_total' => $validated['tarif']['montant_total'],
                    'type_paiement' => $typePaiement,
                    'nombre_tranches' => $nombreTranches,
                    'annee_scolaire' => $validated['tarif']['annee_scolaire'] ?? null,
                ]);

                $tranchesInput = $validated['tarif']['tranches'] ?? [];
                if (empty($tranchesInput)) {
                    // Tranche unique par défaut
                    NiveauTranche::create([
                        'niveau_tarif_id' => $tarif->id,
                        'numero_tranche' => 1,
                        'montant' => $tarif->montant_total,
                        'date_echeance' => null,
                    ]);
                } else {
                    foreach ($tranchesInput as $idx => $t) {
                        NiveauTranche::create([
                            'niveau_tarif_id' => $tarif->id,
                            'numero_tranche' => $t['numero_tranche'] ?? ($idx + 1),
                            'montant' => $t['montant'],
                            'date_echeance' => $t['date_echeance'] ?? null,
                        ]);
                    }
                }
            }

            return $niveau;
        });

        $niveau->load(['formation', 'tarif.tranches'])->loadCount('etudiants');

        return response()->json([
            'status' => 'success',
            'message' => 'Niveau créé avec succès.',
            'data' => $niveau,
        ], 201);
    }

    /**
     * Détails d'un niveau
     */
    public function show(int $id): JsonResponse
    {
        $niveau = Niveau::with(['formation', 'tarif.tranches'])->withCount('etudiants')->findOrFail($id);

        return response()->json([
            'status' => 'success',
            'data' => $niveau,
        ]);
    }

    /**
     * Modification d'un niveau et de ses tarifs
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $niveau = Niveau::findOrFail($id);

        $validated = $request->validate([
            'formation_id' => 'required|exists:formations,id',
            'nom' => [
                'required',
                'string',
                'max:100',
                Rule::unique('niveaux')->where(function ($q) use ($request) {
                    return $q->where('formation_id', $request->input('formation_id'));
                })->ignore($niveau->id),
            ],
            'statut' => 'nullable|string|in:Active,Inactive',

            // Tarifs
            'tarif' => 'nullable|array',
            'tarif.montant_total' => 'nullable|numeric|min:0',
            'tarif.type_paiement' => 'nullable|string|in:une_fois,tranches',
            'tarif.nombre_tranches' => 'nullable|integer|min:1|max:12',
            'tarif.annee_scolaire' => 'nullable|string|max:50',
            'tarif.tranches' => 'nullable|array',
            'tarif.tranches.*.numero_tranche' => 'required_with:tarif.tranches|integer|min:1',
            'tarif.tranches.*.montant' => 'required_with:tarif.tranches|numeric|min:0',
            'tarif.tranches.*.date_echeance' => 'nullable|date',
        ], [
            'nom.required' => 'Le nom du niveau est obligatoire.',
            'nom.unique' => 'Ce niveau existe déjà pour cette formation.',
        ]);

        if (!empty($validated['tarif']['montant_total'])) {
            $montantTotal = (float) $validated['tarif']['montant_total'];
            $tranches = $validated['tarif']['tranches'] ?? [];

            if (!empty($tranches)) {
                $sommeTranches = array_sum(array_column($tranches, 'montant'));
                if (abs($sommeTranches - $montantTotal) > 0.05) {
                    return response()->json([
                        'status' => 'error',
                        'message' => "La somme des tranches (" . number_format($sommeTranches, 2, ',', ' ') . " MAD) doit correspondre exactement au montant total (" . number_format($montantTotal, 2, ',', ' ') . " MAD).",
                    ], 422);
                }
            }
        }

        DB::transaction(function () use ($niveau, $validated) {
            $niveau->update([
                'formation_id' => $validated['formation_id'],
                'nom' => trim($validated['nom']),
                'statut' => $validated['statut'] ?? $niveau->statut,
            ]);

            if (isset($validated['tarif'])) {
                $typePaiement = $validated['tarif']['type_paiement'] ?? 'une_fois';
                $nombreTranches = $typePaiement === 'une_fois' ? 1 : ($validated['tarif']['nombre_tranches'] ?? 1);

                $tarif = NiveauTarif::updateOrCreate(
                    ['niveau_id' => $niveau->id],
                    [
                        'montant_total' => $validated['tarif']['montant_total'] ?? 0,
                        'type_paiement' => $typePaiement,
                        'nombre_tranches' => $nombreTranches,
                        'annee_scolaire' => $validated['tarif']['annee_scolaire'] ?? null,
                    ]
                );

                // Réinitialiser les tranches
                $tarif->tranches()->delete();

                $tranchesInput = $validated['tarif']['tranches'] ?? [];
                if (empty($tranchesInput)) {
                    NiveauTranche::create([
                        'niveau_tarif_id' => $tarif->id,
                        'numero_tranche' => 1,
                        'montant' => $tarif->montant_total,
                        'date_echeance' => null,
                    ]);
                } else {
                    foreach ($tranchesInput as $idx => $t) {
                        NiveauTranche::create([
                            'niveau_tarif_id' => $tarif->id,
                            'numero_tranche' => $t['numero_tranche'] ?? ($idx + 1),
                            'montant' => $t['montant'],
                            'date_echeance' => $t['date_echeance'] ?? null,
                        ]);
                    }
                }
            }
        });

        $niveau->load(['formation', 'tarif.tranches'])->loadCount('etudiants');

        return response()->json([
            'status' => 'success',
            'message' => 'Niveau mis à jour avec succès.',
            'data' => $niveau,
        ]);
    }

    /**
     * Activer / Désactiver un niveau
     */
    public function toggleStatus(int $id): JsonResponse
    {
        $niveau = Niveau::findOrFail($id);
        $newStatut = $niveau->statut === 'Active' ? 'Inactive' : 'Active';

        $niveau->update(['statut' => $newStatut]);
        $niveau->load(['formation', 'tarif.tranches'])->loadCount('etudiants');

        return response()->json([
            'status' => 'success',
            'message' => "Le niveau est maintenant {$newStatut}.",
            'data' => $niveau,
        ]);
    }

    /**
     * Supprimer un niveau si aucun étudiant n'y est rattaché
     */
    public function destroy(int $id): JsonResponse
    {
        $niveau = Niveau::withCount('etudiants')->findOrFail($id);

        if ($niveau->etudiants_count > 0) {
            return response()->json([
                'status' => 'error',
                'message' => 'Impossible de supprimer ce niveau car des étudiants y sont inscrits. Vous pouvez le désactiver.',
            ], 422);
        }

        $niveau->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Niveau supprimé avec succès.',
        ]);
    }
}

