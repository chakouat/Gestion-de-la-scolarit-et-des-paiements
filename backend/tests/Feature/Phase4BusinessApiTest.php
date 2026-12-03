<?php

namespace Tests\Feature;

use App\Models\Echeance;
use App\Models\Echeancier;
use App\Models\Etudiant;
use App\Models\FraisScolarite;
use App\Models\Paiement;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

class Phase4BusinessApiTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;
    protected User $studentUser;
    protected Etudiant $student;
    protected string $adminToken;
    protected string $studentToken;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Créer un administrateur
        $this->admin = User::create([
            'nom' => 'Admin',
            'prenom' => 'Principal',
            'email' => 'admin@nexoria.test',
            'password' => Hash::make('password123'),
            'role' => 'administrateur',
            'is_active' => true,
        ]);
        $this->adminToken = $this->admin->createToken('admin_token')->plainTextToken;

        // 2. Créer un étudiant actif
        $this->studentUser = User::create([
            'nom' => 'Benali',
            'prenom' => 'Karim',
            'email' => 'karim@nexoria.test',
            'password' => Hash::make('password123'),
            'role' => 'etudiant',
            'is_active' => true,
        ]);
        $this->student = Etudiant::create([
            'user_id' => $this->studentUser->id,
            'numero_etudiant' => 'ETU2026999',
            'filiere' => 'Ingénierie Logicielle',
            'niveau' => 'S5',
            'statut' => 'actif',
        ]);
        $this->studentToken = $this->studentUser->createToken('student_token')->plainTextToken;
    }

    /**
     * Test : Inscription d'un étudiant par l'admin avec création de compte et token d'activation
     */
    public function test_admin_can_register_student_with_account_and_activation_token(): void
    {
        $response = $this->withHeader('Authorization', "Bearer {$this->adminToken}")
            ->postJson('/api/admin/students', [
                'nom' => 'Idrissi',
                'prenom' => 'Sara',
                'email' => 'sara.idrissi@nexoria.test',
                'numero_etudiant' => 'ETU2026888',
                'filiere' => 'Ingénierie Logicielle',
                'niveau' => 'S5',
                'date_naissance' => '2004-05-14',
                'sexe' => 'F',
                'telephone' => '0612345678',
                'adresse' => 'Agadir Hay Dakhla',
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('status', 'success')
            ->assertJsonStructure([
                'data' => [
                    'etudiant',
                    'username',
                    'temp_password',
                    'email_sent',
                ],
            ]);

        // Vérifier l'insertion en BDD
        $this->assertDatabaseHas('users', [
            'email' => 'sara.idrissi@nexoria.test',
            'role' => 'etudiant',
            'is_active' => true,
        ]);

        $this->assertDatabaseHas('etudiants', [
            'numero_etudiant' => 'ETU2026888',
            'filiere' => 'Ingénierie Logicielle',
        ]);
    }

    /**
     * Test : Processus d'activation de compte et définition du mot de passe
     */
    public function test_student_can_activate_account_with_token_and_set_password(): void
    {
        $activationToken = Str::random(60);
        $user = User::create([
            'nom' => 'Naciri',
            'prenom' => 'Anas',
            'email' => 'anas@nexoria.test',
            'password' => Hash::make('tempPass'),
            'role' => 'etudiant',
            'is_active' => false,
            'activation_token' => $activationToken,
            'activation_expires_at' => now()->addDays(7),
        ]);

        // 1. Vérification du jeton
        $verifyRes = $this->postJson('/api/verify-activation-token', [
            'token' => $activationToken,
        ]);
        $verifyRes->assertStatus(200)->assertJsonPath('status', 'success');

        // 2. Activation du compte avec nouveau mot de passe
        $activateRes = $this->postJson('/api/activate-account', [
            'token' => $activationToken,
            'password' => 'newSecurePass123',
            'password_confirmation' => 'newSecurePass123',
        ]);

        $activateRes->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonStructure(['access_token', 'user']);

        // Vérifier en base
        $user->refresh();
        $this->assertTrue($user->is_active);
        $this->assertNull($user->activation_token);
        $this->assertTrue(Hash::check('newSecurePass123', $user->password));
    }

    /**
     * Test : CRUD des frais de scolarité par l'admin
     */
    public function test_admin_can_manage_fees(): void
    {
        // Création
        $createRes = $this->withHeader('Authorization', "Bearer {$this->adminToken}")
            ->postJson('/api/admin/fees', [
                'libelle' => 'Frais Scolarité Master IL 2026',
                'montant' => 35000.00,
                'description' => 'Frais annuels de formation spécialisée',
                'statut' => 'actif',
            ]);

        $createRes->assertStatus(201);
        $feeId = $createRes->json('data.id');

        // Liste
        $this->withHeader('Authorization', "Bearer {$this->adminToken}")
            ->getJson('/api/admin/fees')
            ->assertStatus(200)
            ->assertJsonFragment(['libelle' => 'Frais Scolarité Master IL 2026']);

        // Modification
        $this->withHeader('Authorization', "Bearer {$this->adminToken}")
            ->putJson("/api/admin/fees/{$feeId}", [
                'libelle' => 'Frais Scolarité Master IL 2026 - Modifié',
                'montant' => 36000.00,
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.montant', '36000.00');
    }

    /**
     * Test : Création d'un échéancier et génération automatique des tranches
     */
    public function test_admin_can_create_schedule_and_generate_installments(): void
    {
        $fee = FraisScolarite::create([
            'libelle' => 'Licence IL S5',
            'montant' => 12000.00,
            'statut' => 'actif',
        ]);

        $response = $this->withHeader('Authorization', "Bearer {$this->adminToken}")
            ->postJson('/api/admin/schedules', [
                'etudiant_id' => $this->student->id,
                'frais_scolarite_id' => $fee->id,
                'montant_total' => 12000.00,
                'nombre_tranches' => 3,
                'date_debut' => '2026-10-01',
                'periodicite' => 'mensuel',
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('status', 'success');

        $scheduleId = $response->json('data.id');

        // Vérifier que 3 échéances ont été créées
        $this->assertEquals(3, Echeance::where('echeancier_id', $scheduleId)->count());

        // La somme des tranches doit égaler exactement 12000.00
        $sum = Echeance::where('echeancier_id', $scheduleId)->sum('montant');
        $this->assertEquals(12000.00, (float) $sum);
    }

    /**
     * Test : Règle fondamentale Nexoria : refus du paiement partiel et validation du paiement intégral
     */
    public function test_payment_recording_deducts_balance_and_updates_status(): void
    {
        $echeancier = Echeancier::create([
            'etudiant_id' => $this->student->id,
            'date_creation' => now(),
            'montant_total' => 5000.00,
            'statut' => 'En attente',
        ]);

        $echeance = Echeance::create([
            'echeancier_id' => $echeancier->id,
            'date_limite' => now()->addMonth(),
            'montant' => 5000.00,
            'montant_paye' => 0.00,
            'statut' => 'En attente',
        ]);

        // 1. Refus d'un paiement partiel (2000 MAD sur tranche de 5000 MAD)
        $partialPayRes = $this->withHeader('Authorization', "Bearer {$this->adminToken}")
            ->postJson('/api/admin/payments', [
                'echeance_id' => $echeance->id,
                'montant' => 2000.00,
                'mode_paiement' => 'virement',
                'reference' => 'VIR-TEST-001',
            ]);

        $partialPayRes->assertStatus(422)
            ->assertJsonPath('status', 'error')
            ->assertJsonFragment(['montant_exige' => 5000.00]);

        $echeance->refresh();
        $this->assertEquals(0.00, (float) $echeance->montant_paye);
        $this->assertEquals('En attente', $echeance->statut);

        // 2. Paiement intégral de la tranche (5000 MAD)
        $fullPayRes = $this->withHeader('Authorization', "Bearer {$this->adminToken}")
            ->postJson('/api/admin/payments', [
                'echeance_id' => $echeance->id,
                'montant' => 5000.00,
                'mode_paiement' => 'virement',
                'reference' => 'VIR-TEST-002',
            ]);

        $fullPayRes->assertStatus(201)
            ->assertJsonPath('status', 'success');

        $echeance->refresh();
        $this->assertEquals(5000.00, (float) $echeance->montant_paye);
        $this->assertEquals(0.00, $echeance->reste_a_payer);
        $this->assertEquals('Payé', $echeance->statut);

        // Vérifier la génération automatique du reçu
        $this->assertDatabaseHas('recus', [
            'paiement_id' => $fullPayRes->json('data.paiement.id'),
        ]);
    }

    /**
     * Test : Espace étudiant protégé et isolation des données
     */
    public function test_student_can_only_access_their_own_financial_overview(): void
    {
        // L'étudiant peut accéder à sa propre situation
        $response = $this->withHeader('Authorization', "Bearer {$this->studentToken}")
            ->getJson('/api/student/financial-overview');

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonStructure([
                'data' => [
                    'synthese' => ['total_frais', 'total_paye', 'reste_a_payer'],
                    'echeanciers',
                    'paiements_recents',
                ],
            ]);

        // L'étudiant n'a PAS le droit d'accéder aux routes admin (403 Forbidden)
        $adminRes = $this->withHeader('Authorization', "Bearer {$this->studentToken}")
            ->getJson('/api/admin/students');

        $adminRes->assertStatus(403);
    }

    /**
     * Test : Tableau de bord KPIs pour l'admin
     */
    public function test_admin_dashboard_overview_returns_real_kpis_and_charts(): void
    {
        $response = $this->withHeader('Authorization', "Bearer {$this->adminToken}")
            ->getJson('/api/admin/dashboard/overview');

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonStructure([
                'data' => [
                    'kpis' => [
                        'total_etudiants',
                        'etudiants_actifs',
                        'total_frais',
                        'total_paye',
                        'reste_a_payer',
                        'taux_recouvrement',
                        'echeances_en_attente',
                        'echeances_en_retard',
                        'total_paiements',
                    ],
                    'charts' => [
                        'evolution_mensuelle',
                        'repartition_statuts',
                        'repartition_filieres',
                    ],
                    'activites' => [
                        'derniers_etudiants',
                        'derniers_paiements',
                        'dernieres_charges',
                    ],
                    'prochaines_echeances',
                    'alertes_financieres',
                ],
            ]);
    }
}
