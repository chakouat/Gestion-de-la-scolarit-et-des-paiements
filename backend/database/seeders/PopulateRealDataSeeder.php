<?php

namespace Database\Seeders;

use App\Models\Echeance;
use App\Models\Echeancier;
use App\Models\Etudiant;
use App\Models\FraisScolarite;
use App\Models\Paiement;
use App\Models\Recu;
use App\Models\Relance;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class PopulateRealDataSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Frais de scolarité complets et variés
        $frais1 = FraisScolarite::firstOrCreate(
            ['libelle' => 'Scolarité Annuelle IL - S5/S6'],
            [
                'montant' => 25000.00,
                'description' => 'Frais de scolarité complets pour l\'année universitaire 2026/2027.',
                'statut' => 'actif',
            ]
        );

        $frais2 = FraisScolarite::firstOrCreate(
            ['libelle' => 'Frais d\'inscription et assurance'],
            [
                'montant' => 3000.00,
                'description' => 'Frais administratifs, adhésion et assurance obligatoire.',
                'statut' => 'actif',
            ]
        );

        $frais3 = FraisScolarite::firstOrCreate(
            ['libelle' => 'Frais de certification & ateliers'],
            [
                'montant' => 1500.00,
                'description' => 'Accès aux modules de certification IT et ateliers pratiques.',
                'statut' => 'actif',
            ]
        );

        $frais4 = FraisScolarite::firstOrCreate(
            ['libelle' => 'Accompagnement Projet de Fin d\'Études (PFE)'],
            [
                'montant' => 2000.00,
                'description' => 'Frais d\'encadrement académique, soutenance et validation de stage PFE.',
                'statut' => 'actif',
            ]
        );

        $frais5 = FraisScolarite::firstOrCreate(
            ['libelle' => 'Droits d\'examen & Certification officielle'],
            [
                'montant' => 1200.00,
                'description' => 'Frais de délivrance des diplômes officiels et attestations homologuées.',
                'statut' => 'actif',
            ]
        );

        // 2. Assurer les reçus pour les paiements existants
        $p1 = Paiement::find(1);
        if ($p1) {
            Recu::firstOrCreate(
                ['paiement_id' => $p1->id],
                [
                    'numero' => 'REC-20261020-0001',
                    'date_generation' => $p1->date_paiement ?? now()->subMonth(),
                    'chemin_fichier' => 'receipts/REC-20261020-0001.pdf',
                ]
            );
        }

        $p2 = Paiement::find(2);
        if ($p2) {
            Recu::firstOrCreate(
                ['paiement_id' => $p2->id],
                [
                    'numero' => 'REC-20261113-0002',
                    'date_generation' => $p2->date_paiement ?? now()->subDays(15),
                    'chemin_fichier' => 'receipts/REC-20261113-0002.pdf',
                ]
            );
        }

        // 3. Échéancier et Paiement pour Étudiante 2 (Fatima Zahra Bennani)
        $etu2 = Etudiant::find(2);
        if ($etu2) {
            $echBennani = Echeancier::firstOrCreate(
                ['etudiant_id' => $etu2->id],
                [
                    'frais_scolarite_id' => $frais1->id,
                    'date_creation' => Carbon::now()->subMonths(2),
                    'montant_total' => 25000.00,
                    'statut' => 'En cours',
                ]
            );

            // Tranche 1 réglée par chèque
            $ech1Bennani = Echeance::firstOrCreate(
                ['echeancier_id' => $echBennani->id, 'montant' => 10000.00],
                [
                    'date_limite' => Carbon::now()->subDays(20),
                    'montant_paye' => 10000.00,
                    'statut' => 'Payé',
                ]
            );

            // Tranche 2 à venir
            $ech2Bennani = Echeance::firstOrCreate(
                ['echeancier_id' => $echBennani->id, 'montant' => 10000.00, 'date_limite' => Carbon::now()->addDays(25)->toDateString()],
                [
                    'montant_paye' => 0.00,
                    'statut' => 'En attente',
                ]
            );

            // Tranche 3 à venir
            $ech3Bennani = Echeance::firstOrCreate(
                ['echeancier_id' => $echBennani->id, 'montant' => 5000.00],
                [
                    'date_limite' => Carbon::now()->addDays(60),
                    'montant_paye' => 0.00,
                    'statut' => 'En attente',
                ]
            );

            // Paiement pour Tranche 1
            $pay3 = Paiement::firstOrCreate(
                ['reference' => 'PAY-2026-CHQ-003'],
                [
                    'etudiant_id' => $etu2->id,
                    'echeance_id' => $ech1Bennani->id,
                    'date_paiement' => Carbon::now()->subDays(21),
                    'montant' => 10000.00,
                    'mode_paiement' => 'cheque',
                    'statut' => 'Validé',
                    'note' => 'Chèque n° 8492041 Attijariwafa Bank - Réceptionné au secrétariat.',
                ]
            );

            Recu::firstOrCreate(
                ['paiement_id' => $pay3->id],
                [
                    'numero' => 'REC-20261107-0003',
                    'date_generation' => $pay3->date_paiement,
                    'chemin_fichier' => 'receipts/REC-20261107-0003.pdf',
                ]
            );
        }

        // 4. Échéancier et Relance pour Étudiant 3 (Mehdi Chraibi)
        $etu3 = Etudiant::find(3);
        if ($etu3) {
            $echChraibi = Echeancier::firstOrCreate(
                ['etudiant_id' => $etu3->id],
                [
                    'frais_scolarite_id' => $frais2->id,
                    'date_creation' => Carbon::now()->subMonth(),
                    'montant_total' => 3000.00,
                    'statut' => 'En retard',
                ]
            );

            $ech1Chraibi = Echeance::firstOrCreate(
                ['echeancier_id' => $echChraibi->id],
                [
                    'date_limite' => Carbon::now()->subDays(12),
                    'montant' => 3000.00,
                    'montant_paye' => 0.00,
                    'statut' => 'En retard',
                ]
            );

            // Relances pour Mehdi Chraibi
            Relance::firstOrCreate(
                ['echeance_id' => $ech1Chraibi->id, 'canal' => 'email'],
                [
                    'date_envoi' => Carbon::now()->subDays(4),
                    'message' => 'Bonjour Mehdi Chraibi,\n\nVotre échéance de 3 000 MAD relative aux Frais d\'inscription et assurance est échue depuis le ' . Carbon::now()->subDays(12)->format('d/m/Y') . '.\n\nMerci de procéder au règlement rapide.',
                    'statut' => 'Envoyée',
                ]
            );

            Relance::firstOrCreate(
                ['echeance_id' => $ech1Chraibi->id, 'canal' => 'Notification interne'],
                [
                    'date_envoi' => Carbon::now()->subDays(1),
                    'message' => 'Rappel administratif : solde de scolarité en attente. Contactez la comptabilité.',
                    'statut' => 'Envoyée',
                ]
            );
        }

        // 5. Paiement pour Étudiant 4 (Marouane Chakouat)
        $etu4 = Etudiant::find(4);
        if ($etu4) {
            $echeanceChakouat = Echeance::whereHas('echeancier', function ($q) use ($etu4) {
                $q->where('etudiant_id', $etu4->id);
            })->first();

            if ($echeanceChakouat && $echeanceChakouat->montant_paye == 0) {
                $echeanceChakouat->montant_paye = $echeanceChakouat->montant;
                $echeanceChakouat->statut = 'Payé';
                $echeanceChakouat->save();

                $pay4 = Paiement::firstOrCreate(
                    ['reference' => 'PAY-2026-ESP-004'],
                    [
                        'etudiant_id' => $etu4->id,
                        'echeance_id' => $echeanceChakouat->id,
                        'date_paiement' => Carbon::now()->subDays(3),
                        'montant' => $echeanceChakouat->montant,
                        'mode_paiement' => 'especes',
                        'statut' => 'Validé',
                        'note' => 'Règlement en espèces à la caisse principale.',
                    ]
                );

                Recu::firstOrCreate(
                    ['paiement_id' => $pay4->id],
                    [
                        'numero' => 'REC-20261125-0004',
                        'date_generation' => $pay4->date_paiement,
                        'chemin_fichier' => 'receipts/REC-20261125-0004.pdf',
                    ]
                );
            }
        }
    }
}
