<?php

namespace Tests\Feature;

use App\Models\Formation;
use App\Models\Niveau;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class FormationsNiveauxTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;
    protected User $studentUser;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::create([
            'nom' => 'Admin',
            'prenom' => 'Super',
            'email' => 'admin@zen.local',
            'password' => Hash::make('password'),
            'role' => 'administrateur',
            'is_active' => true,
        ]);

        $this->studentUser = User::create([
            'nom' => 'Etudiant',
            'prenom' => 'Test',
            'email' => 'student@zen.local',
            'password' => Hash::make('password'),
            'role' => 'etudiant',
            'is_active' => true,
        ]);
    }

    public function test_admin_can_create_and_list_formations(): void
    {
        $response = $this->actingAs($this->admin)->postJson('/api/admin/formations', [
            'nom' => 'Génie Informatique',
            'description' => 'Formation d\'ingénieurs en informatique',
            'statut' => 'Active',
        ]);

        $response->assertStatus(201)
                 ->assertJsonPath('status', 'success')
                 ->assertJsonPath('data.nom', 'Génie Informatique');

        $list = $this->actingAs($this->admin)->getJson('/api/admin/formations');
        $list->assertStatus(200)
             ->assertJsonPath('status', 'success')
             ->assertJsonCount(1, 'data');
    }

    public function test_cannot_create_duplicate_formation_name(): void
    {
        Formation::create(['nom' => 'Cybersécurité', 'statut' => 'Active']);

        $response = $this->actingAs($this->admin)->postJson('/api/admin/formations', [
            'nom' => 'Cybersécurité',
        ]);

        $response->assertStatus(422);
    }

    public function test_admin_can_create_level_with_fee_installments(): void
    {
        $formation = Formation::create(['nom' => 'Intelligence Artificielle', 'statut' => 'Active']);

        $response = $this->actingAs($this->admin)->postJson('/api/admin/niveaux', [
            'formation_id' => $formation->id,
            'nom' => 'Master 1',
            'statut' => 'Active',
            'tarif' => [
                'montant_total' => 30000.00,
                'type_paiement' => 'tranches',
                'nombre_tranches' => 2,
                'annee_scolaire' => '2026-2027',
                'tranches' => [
                    ['numero_tranche' => 1, 'montant' => 15000.00, 'date_echeance' => '2026-10-15'],
                    ['numero_tranche' => 2, 'montant' => 15000.00, 'date_echeance' => '2027-01-15'],
                ],
            ],
        ]);

        $response->assertStatus(201)
                 ->assertJsonPath('status', 'success')
                 ->assertJsonPath('data.nom', 'Master 1')
                 ->assertJsonPath('data.tarif.montant_total', '30000.00');
    }

    public function test_level_creation_fails_if_tranches_sum_does_not_match_total(): void
    {
        $formation = Formation::create(['nom' => 'Data Science', 'statut' => 'Active']);

        $response = $this->actingAs($this->admin)->postJson('/api/admin/niveaux', [
            'formation_id' => $formation->id,
            'nom' => 'Licence 3',
            'statut' => 'Active',
            'tarif' => [
                'montant_total' => 20000.00,
                'type_paiement' => 'tranches',
                'nombre_tranches' => 2,
                'tranches' => [
                    ['numero_tranche' => 1, 'montant' => 10000.00],
                    ['numero_tranche' => 2, 'montant' => 5000.00], // Somme 15 000 != 20 000
                ],
            ],
        ]);

        $response->assertStatus(422)
                 ->assertJsonPath('status', 'error');
    }

    public function test_registering_student_does_not_create_automatic_financial_schedule(): void
    {
        $formation = Formation::create(['nom' => 'Cloud Computing', 'statut' => 'Active']);
        $niveau = Niveau::create(['formation_id' => $formation->id, 'nom' => 'Niveau 1', 'statut' => 'Active']);

        $response = $this->actingAs($this->admin)->postJson('/api/admin/students', [
            'nom' => 'Berrada',
            'prenom' => 'Amine',
            'email' => 'amine.berrada@zen.local',
            'formation_id' => $formation->id,
            'niveau_id' => $niveau->id,
            'annee_scolaire' => '2026-2027',
        ]);

        $response->assertStatus(201)
                 ->assertJsonPath('status', 'success');

        $student = \App\Models\Etudiant::where('numero_etudiant', 'like', 'ETU-%')->first();
        $this->assertNotNull($student);
        $this->assertEquals($formation->id, $student->formation_id);
        $this->assertEquals($niveau->id, $student->niveau_id);

        // Aucune information financière ni échéancier ne doit être créé automatiquement
        $this->assertEquals(0, $student->echeanciers()->count());
    }

    public function test_unauthorized_user_cannot_manage_formations(): void
    {
        $response = $this->actingAs($this->studentUser)->getJson('/api/admin/formations');
        $response->assertStatus(403);
    }
}

