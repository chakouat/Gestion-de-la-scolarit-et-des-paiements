<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Echeance;
use App\Models\Echeancier;
use App\Models\Etudiant;
use App\Models\FraisScolarite;
use App\Models\Paiement;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    /**
     * Retourne toutes les données synthétiques du tableau de bord d'administration
     */
    public function overview(): JsonResponse
    {
        // 1. Indicateurs clés (KPIs)
        $totalStudents = Etudiant::count();
        $activeStudents = Etudiant::where('statut', 'actif')->count();
        $totalFrais = (float) Echeancier::sum('montant_total');
        $totalPaye = (float) Paiement::where('statut', 'Validé')->sum('montant');
        $resteAPayer = max(0.00, round($totalFrais - $totalPaye, 2));

        // Actualiser les retards
        Echeance::whereNotIn('statut', ['Payé', 'paye'])
            ->where('date_limite', '<', now()->startOfDay())
            ->update(['statut' => 'En retard']);

        $nbEcheancesPayees = Echeance::whereIn('statut', ['Payé', 'paye'])->count();
        $nbEcheancesEnRetard = Echeance::where('statut', 'En retard')->count();
        $nbEcheancesEnAttente = Echeance::whereNotIn('statut', ['Payé', 'paye', 'En retard'])
            ->count();
        $nbPaiements = Paiement::count();

        // 2. Graphiques
        // A. Évolution mensuelle des encaissements (6 derniers mois)
        $sixMoisAvant = now()->subMonths(5)->startOfMonth();
        $paiementsRecents = Paiement::where('statut', 'Validé')
            ->where('date_paiement', '>=', $sixMoisAvant)
            ->get(['date_paiement', 'montant']);

        $paiementsMensuels = [];
        foreach ($paiementsRecents as $p) {
            $mKey = $p->date_paiement ? Carbon::parse($p->date_paiement)->format('Y-m') : null;
            if ($mKey) {
                $paiementsMensuels[$mKey] = ($paiementsMensuels[$mKey] ?? 0.0) + (float) $p->montant;
            }
        }

        $evolutionMensuelle = [];
        for ($i = 5; $i >= 0; $i--) {
            $m = now()->subMonths($i);
            $key = $m->format('Y-m');
            $nomMois = $m->translatedFormat('M Y');
            $evolutionMensuelle[] = [
                'mois_cle' => $key,
                'label' => ucfirst($nomMois),
                'total' => (float) ($paiementsMensuels[$key] ?? 0.0),
            ];
        }

        // B. Répartition des échéances par statut
        $repartitionStatuts = [
            'payees' => $nbEcheancesPayees,
            'en_attente' => $nbEcheancesEnAttente,
            'en_retard' => $nbEcheancesEnRetard,
        ];

        // C. Répartition des étudiants par filière
        $repartitionFilieres = Etudiant::select('filiere', DB::raw('count(*) as count'))
            ->groupBy('filiere')
            ->get()
            ->map(function ($f) {
                return [
                    'filiere' => $f->filiere,
                    'count' => (int) $f->count,
                ];
            });

        // 3. Dernières activités
        // Derniers étudiants inscrits
        $derniersEtudiants = Etudiant::with('user')
            ->latest('id')
            ->take(5)
            ->get()
            ->map(function ($e) {
                return [
                    'id' => $e->id,
                    'nom_complet' => $e->user?->nom_complet ?? "{$e->prenom} {$e->nom}",
                    'email' => $e->user?->email,
                    'numero_etudiant' => $e->numero_etudiant,
                    'filiere' => $e->filiere,
                    'niveau' => $e->niveau,
                    'statut' => $e->statut,
                    'created_at' => $e->created_at?->format('Y-m-d H:i'),
                ];
            });

        // Derniers paiements enregistrés
        $derniersPaiements = Paiement::with(['etudiant.user', 'recu', 'echeance.echeancier.fraisScolarite'])
            ->latest('date_paiement')
            ->take(5)
            ->get()
            ->map(function ($p) {
                return [
                    'id' => $p->id,
                    'reference' => $p->reference_transaction ?? $p->reference ?? "PAY-{$p->id}",
                    'etudiant_nom' => $p->etudiant?->user?->nom_complet ?? "{$p->etudiant?->prenom} {$p->etudiant?->nom}",
                    'numero_etudiant' => $p->etudiant?->numero_etudiant,
                    'montant' => (float) $p->montant,
                    'mode_paiement' => $p->mode_paiement ?? 'virement',
                    'date_paiement' => $p->date_paiement?->format('Y-m-d H:i'),
                    'recu_numero' => $p->recu?->numero_recu ?? $p->recu?->numero ?? "REC-{$p->id}",
                ];
            });

        // Prochaines échéances (urgentes et en attente)
        $prochainesEcheances = Echeance::with(['echeancier.etudiant.user', 'echeancier.fraisScolarite'])
            ->whereNotIn('statut', ['Payé', 'paye'])
            ->orderBy('date_limite', 'asc')
            ->take(6)
            ->get()
            ->map(function ($e) {
                return [
                    'id' => $e->id,
                    'etudiant_nom' => $e->echeancier?->etudiant?->user?->nom_complet ?? "{$e->echeancier?->etudiant?->prenom} {$e->echeancier?->etudiant?->nom}",
                    'numero_etudiant' => $e->echeancier?->etudiant?->numero_etudiant,
                    'filiere' => $e->echeancier?->etudiant?->filiere,
                    'montant' => (float) $e->montant,
                    'montant_paye' => (float) $e->montant_paye,
                    'reste_a_payer' => $e->reste_a_payer,
                    'date_limite' => $e->date_limite?->format('Y-m-d'),
                    'statut' => $e->statut,
                    'is_late' => $e->verifierRetard(),
                    'is_urgent' => $e->date_limite <= now()->addDays(7),
                ];
            });

        // 4. Alertes financières
        $alertesRetard = Echeance::with('echeancier.etudiant.user')
            ->where('statut', 'En retard')
            ->orderBy('date_limite', 'asc')
            ->take(5)
            ->get()
            ->map(function ($e) {
                return [
                    'echeance_id' => $e->id,
                    'etudiant_nom' => $e->echeancier?->etudiant?->user?->nom_complet ?? "{$e->echeancier?->etudiant?->prenom} {$e->echeancier?->etudiant?->nom}",
                    'numero_etudiant' => $e->echeancier?->etudiant?->numero_etudiant,
                    'reste_a_payer' => $e->reste_a_payer,
                    'date_limite' => $e->date_limite?->format('Y-m-d'),
                    'jours_retard' => now()->startOfDay()->diffInDays($e->date_limite, false) * -1,
                ];
            });

        // 5. Dernières charges créées (échéanciers récents)
        $dernieresCharges = Echeancier::with(['etudiant.user', 'fraisScolarite'])
            ->latest('id')
            ->take(5)
            ->get()
            ->map(function ($ech) {
                return [
                    'id' => $ech->id,
                    'intitule' => $ech->fraisScolarite?->libelle ?? 'Frais personnalisés',
                    'type_frais' => $ech->fraisScolarite?->libelle ?? 'Scolarité annuelle',
                    'etudiant_nom' => $ech->etudiant?->user?->nom_complet ?? "{$ech->etudiant?->prenom} {$ech->etudiant?->nom}",
                    'numero_etudiant' => $ech->etudiant?->numero_etudiant,
                    'montant' => (float) $ech->montant_total,
                    'date_creation' => $ech->created_at ? $ech->created_at->format('Y-m-d') : ($ech->date_creation ? Carbon::parse($ech->date_creation)->format('Y-m-d') : now()->format('Y-m-d')),
                    'statut' => $ech->statut ?? 'Actif',
                ];
            });

        return response()->json([
            'status' => 'success',
            'data' => [
                'kpis' => [
                    'total_etudiants' => $totalStudents,
                    'etudiants_actifs' => $activeStudents,
                    'total_frais' => $totalFrais,
                    'total_paye' => $totalPaye,
                    'reste_a_payer' => $resteAPayer,
                    'taux_recouvrement' => $totalFrais > 0 ? round(($totalPaye / $totalFrais) * 100, 1) : 0,
                    'echeances_en_attente' => $nbEcheancesEnAttente,
                    'echeances_en_retard' => $nbEcheancesEnRetard,
                    'total_paiements' => $nbPaiements,
                ],
                'charts' => [
                    'evolution_mensuelle' => $evolutionMensuelle,
                    'repartition_statuts' => $repartitionStatuts,
                    'repartition_filieres' => $repartitionFilieres,
                ],
                'activites' => [
                    'derniers_etudiants' => $derniersEtudiants,
                    'derniers_paiements' => $derniersPaiements,
                    'dernieres_charges' => $dernieresCharges,
                ],
                'prochaines_echeances' => $prochainesEcheances,
                'alertes_financieres' => $alertesRetard,
            ],
        ]);
    }
}
