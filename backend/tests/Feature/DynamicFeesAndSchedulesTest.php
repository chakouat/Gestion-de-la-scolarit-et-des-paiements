<?php

namespace Tests\Feature;

use App\Models\Echeance;
use App\Models\Echeancier;
use App\Models\Etudiant;
use App\Models\Formation;
use App\Models\FraisScolarite;
use App\Models\Niveau;
use App\Models\Paiement;
use App\Models\Recu;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class DynamicFeesAndSchedulesTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;
    protected string $adminToken;
    protected Formation $formation;
    protected Niveau $niveau;
    protected Etudiant $etudiant;

    protected function setUp(): void
    {
        parent::setUp();

        // Admin
        $this->admin = User::create([
            'nom' => 'Directeur',
            'prenom' => 'Admin',
            'email' => 'admin@nexoria.test',
            'password' => Hash::make('password123'),
            'role' => 'administrateur',
            'is_active' => true,
        ]);
        $this->adminToken = $this->admin->createToken('test_token')->plainTextToken;

        // Formation & Niveau
        $this->formation = Formation::create([
            'nom' => 'Développement Web Fullstack',
            'description' => 'Formation certifiante',
            'statut' => 'Active',
        ]);

        $this->niveau = Niveau::create([
            'formation_id' => $this->formation->id,
            'nom' => 'S1 - Fondamentaux',
            'statut' => 'Active',
        ]);

        // Étudiant
        $userStudent = User::create([
            'nom' => 'Tazi',
            'prenom' => 'Amine',
            'email' => 'amine.tazi@nexoria.test',
            'password' => Hash::make('password123'),
            'role' => 'etudiant',
            'is_active' => true,
        ]);

        $this->etudiant = Etudiant::create([
            'user_id' => $userStudent->id,
            'formation_id' => $this->formation->id,
            'niveau_id' => $this->niveau->id,
            'numero_etudiant' => 'ETU2026777',
            'filiere' => $this->formation->nom,
            'niveau' => $this->niveau->nom,
            'annee_scolaire' => '2026-2027',
            'statut' => 'actif',
        ]);
    }

    /**
     * Test 1 : Création de frais par formation et niveau
     */
    public function test_admin_can_create_fee_linked_to_formation_and_niveau(): void
    {
        $res = $this->withHeader('Authorization', "Bearer {$this->adminToken}")
            ->postJson('/api/admin/fees', [
                'formation_id' => $this->formation->id,
                'niveau_id' => $this->niveau->id,
                'libelle' => 'Frais d\'inscription',
                'montant' => 500.00,
                'annee_scolaire' => '2026-2027',
                'statut' => 'actif',
            ]);

        $res->assertStatus(201)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.formation_id', $this->formation->id)
            ->assertJsonPath('data.niveau_id', $this->niveau->id);
    }

    /**
     * Test 2 : Récupération automatique des frais associés à un étudiant (prepare-student)
     */
    public function test_automatic_retrieval_and_sum_of_fees_for_student(): void
    {
        // Configurer 3 frais
        FraisScolarite::create([
            'formation_id' => $this->formation->id,
            'niveau_id' => $this->niveau->id,
            'libelle' => 'Frais d\'inscription',
            'montant' => 500.00,
            'statut' => 'actif',
        ]);
        FraisScolarite::create([
            'formation_id' => $this->formation->id,
            'niveau_id' => $this->niveau->id,
            'libelle' => 'Frais de scolarité',
            'montant' => 2000.00,
            'statut' => 'actif',
        ]);
        FraisScolarite::create([
            'formation_id' => $this->formation->id,
            'niveau_id' => $this->niveau->id,
            'libelle' => 'Frais de dossier',
            'montant' => 300.00,
            'statut' => 'actif',
        ]);

        $res = $this->withHeader('Authorization', "Bearer {$this->adminToken}")
            ->getJson("/api/admin/schedules/prepare-student?etudiant_id={$this->etudiant->id}");

        $res->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.formation.id', $this->formation->id)
            ->assertJsonPath('data.niveau.id', $this->niveau->id)
            ->assertJsonPath('data.nb_frais', 3);

        $this->assertEquals(2800.00, (float) $res->json('data.total_montant'));
    }

    /**
     * Test 3 : Génération de l'échéancier avec tranches et validation d'équilibre
     */
    public function test_schedule_generation_with_tranches_and_exact_sum(): void
    {
        $payloadFails = [
            'etudiant_id' => $this->etudiant->id,
            'montant_total' => 2800.00,
            'tranches' => [
                ['montant' => 1000.00, 'date_limite' => '2026-12-01'],
                ['montant' => 1000.00, 'date_limite' => '2027-01-01'], // 2000 != 2800
            ],
        ];

        // Doit échouer car 2000 != 2800
        $this->withHeader('Authorization', "Bearer {$this->adminToken}")
            ->postJson('/api/admin/schedules', $payloadFails)
            ->assertStatus(500); // InvalidArgumentException

        // Doit réussir avec 1000 + 900 + 900 = 2800
        $payloadSuccess = [
            'etudiant_id' => $this->etudiant->id,
            'montant_total' => 2800.00,
            'tranches' => [
                ['montant' => 1000.00, 'date_limite' => '2026-12-01'],
                ['montant' => 900.00, 'date_limite' => '2027-02-01'],
                ['montant' => 900.00, 'date_limite' => '2027-04-01'],
            ],
        ];

        $res = $this->withHeader('Authorization', "Bearer {$this->adminToken}")
            ->postJson('/api/admin/schedules', $payloadSuccess);

        $res->assertStatus(201)
            ->assertJsonPath('status', 'success');

        $this->assertDatabaseHas('echeanciers', [
            'etudiant_id' => $this->etudiant->id,
            'montant_total' => 2800.00,
        ]);
        $this->assertEquals(3, Echeance::count());
    }

    /**
     * Test 4 : Refus strict du paiement partiel et validation du paiement intégral avec reçu
     */
    public function test_no_partial_payment_and_full_payment_issues_receipt(): void
    {
        $echeancier = Echeancier::create([
            'etudiant_id' => $this->etudiant->id,
            'date_creation' => now(),
            'montant_total' => 1000.00,
            'statut' => 'En attente',
        ]);

        $echeance = Echeance::create([
            'echeancier_id' => $echeancier->id,
            'date_limite' => now()->addDays(15),
            'montant' => 1000.00,
            'montant_paye' => 0.00,
            'statut' => 'En attente',
        ]);

        // Tentative de paiement partiel de 400 MAD -> REFUSÉ
        $partialRes = $this->withHeader('Authorization', "Bearer {$this->adminToken}")
            ->postJson('/api/admin/payments', [
                'echeance_id' => $echeance->id,
                'montant' => 400.00,
                'mode_paiement' => 'especes',
            ]);

        $partialRes->assertStatus(422)
            ->assertJsonPath('status', 'error');

        // Paiement intégral de 1000 MAD -> ACCEPTÉ
        $fullRes = $this->withHeader('Authorization', "Bearer {$this->adminToken}")
            ->postJson('/api/admin/payments', [
                'echeance_id' => $echeance->id,
                'montant' => 1000.00,
                'mode_paiement' => 'virement',
                'reference' => 'VIR-FULL-2800',
            ]);

        $fullRes->assertStatus(201);
        $echeance->refresh();
        $this->assertEquals('Payé', $echeance->statut);
        $this->assertEquals(1000.00, (float) $echeance->montant_paye);

        // Reçu généré
        $this->assertDatabaseHas('recus', [
            'paiement_id' => $fullRes->json('data.paiement.id'),
        ]);
    }
}
