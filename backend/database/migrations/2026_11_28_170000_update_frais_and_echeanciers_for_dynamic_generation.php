<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Ajouter formation_id, niveau_id et annee_scolaire à frais_scolarite
        Schema::table('frais_scolarite', function (Blueprint $table) {
            if (!Schema::hasColumn('frais_scolarite', 'formation_id')) {
                $table->foreignId('formation_id')->nullable()->after('id')->constrained('formations')->cascadeOnDelete();
            }
            if (!Schema::hasColumn('frais_scolarite', 'niveau_id')) {
                $table->foreignId('niveau_id')->nullable()->after('formation_id')->constrained('niveaux')->cascadeOnDelete();
            }
            if (!Schema::hasColumn('frais_scolarite', 'annee_scolaire')) {
                $table->string('annee_scolaire', 20)->default('2026-2027')->nullable()->after('montant');
            }
        });

        // 2. Ajouter formation_id, niveau_id, annee_scolaire et details_frais à echeanciers
        Schema::table('echeanciers', function (Blueprint $table) {
            if (!Schema::hasColumn('echeanciers', 'formation_id')) {
                $table->foreignId('formation_id')->nullable()->after('etudiant_id')->constrained('formations')->nullOnDelete();
            }
            if (!Schema::hasColumn('echeanciers', 'niveau_id')) {
                $table->foreignId('niveau_id')->nullable()->after('formation_id')->constrained('niveaux')->nullOnDelete();
            }
            if (!Schema::hasColumn('echeanciers', 'annee_scolaire')) {
                $table->string('annee_scolaire', 20)->default('2026-2027')->nullable()->after('montant_total');
            }
            if (!Schema::hasColumn('echeanciers', 'details_frais')) {
                $table->json('details_frais')->nullable()->after('annee_scolaire');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('frais_scolarite', function (Blueprint $table) {
            if (Schema::hasColumn('frais_scolarite', 'niveau_id')) {
                $table->dropForeign(['niveau_id']);
                $table->dropColumn('niveau_id');
            }
            if (Schema::hasColumn('frais_scolarite', 'formation_id')) {
                $table->dropForeign(['formation_id']);
                $table->dropColumn('formation_id');
            }
            if (Schema::hasColumn('frais_scolarite', 'annee_scolaire')) {
                $table->dropColumn('annee_scolaire');
            }
        });

        Schema::table('echeanciers', function (Blueprint $table) {
            if (Schema::hasColumn('echeanciers', 'niveau_id')) {
                $table->dropForeign(['niveau_id']);
                $table->dropColumn('niveau_id');
            }
            if (Schema::hasColumn('echeanciers', 'formation_id')) {
                $table->dropForeign(['formation_id']);
                $table->dropColumn('formation_id');
            }
            if (Schema::hasColumn('echeanciers', 'annee_scolaire')) {
                $table->dropColumn('annee_scolaire');
            }
            if (Schema::hasColumn('echeanciers', 'details_frais')) {
                $table->dropColumn('details_frais');
            }
        });
    }
};
