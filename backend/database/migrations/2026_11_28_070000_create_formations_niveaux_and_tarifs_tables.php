<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateFormationsNiveauxAndTarifsTables extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Table Formations
        if (!Schema::hasTable('formations')) {
            Schema::create('formations', function (Blueprint $table) {
                $table->id();
                $table->string('nom')->unique();
                $table->text('description')->nullable();
                $table->string('statut')->default('Active'); // Active, Inactive
                $table->timestamps();
            });
        }

        // 2. Table Niveaux
        if (!Schema::hasTable('niveaux')) {
            Schema::create('niveaux', function (Blueprint $table) {
                $table->id();
                $table->foreignId('formation_id')->constrained('formations')->onDelete('restrict');
                $table->string('nom');
                $table->string('statut')->default('Active'); // Active, Inactive
                $table->timestamps();

                // Un niveau est unique au sein d'une même formation
                $table->unique(['formation_id', 'nom']);
            });
        }

        // 3. Table Niveau Tarifs (Configuration financière du niveau)
        if (!Schema::hasTable('niveau_tarifs')) {
            Schema::create('niveau_tarifs', function (Blueprint $table) {
                $table->id();
                $table->foreignId('niveau_id')->constrained('niveaux')->onDelete('cascade');
                $table->decimal('montant_total', 10, 2);
                $table->string('type_paiement')->default('une_fois'); // une_fois, tranches
                $table->integer('nombre_tranches')->default(1);
                $table->string('annee_scolaire')->nullable();
                $table->timestamps();
            });
        }

        // 4. Table Niveau Tranches (Détail de chaque tranche)
        if (!Schema::hasTable('niveau_tranches')) {
            Schema::create('niveau_tranches', function (Blueprint $table) {
                $table->id();
                $table->foreignId('niveau_tarif_id')->constrained('niveau_tarifs')->onDelete('cascade');
                $table->integer('numero_tranche')->default(1);
                $table->decimal('montant', 10, 2);
                $table->date('date_echeance')->nullable();
                $table->timestamps();
            });
        }

        // 5. Modification de la table etudiants pour ajouter les clés étrangères formation_id et niveau_id
        if (Schema::hasTable('etudiants')) {
            Schema::table('etudiants', function (Blueprint $table) {
                if (!Schema::hasColumn('etudiants', 'formation_id')) {
                    $table->foreignId('formation_id')->nullable()->after('user_id')->constrained('formations')->onDelete('set null');
                }
                if (!Schema::hasColumn('etudiants', 'niveau_id')) {
                    $table->foreignId('niveau_id')->nullable()->after('formation_id')->constrained('niveaux')->onDelete('set null');
                }
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('etudiants')) {
            Schema::table('etudiants', function (Blueprint $table) {
                if (Schema::hasColumn('etudiants', 'niveau_id')) {
                    $table->dropForeign(['niveau_id']);
                    $table->dropColumn('niveau_id');
                }
                if (Schema::hasColumn('etudiants', 'formation_id')) {
                    $table->dropForeign(['formation_id']);
                    $table->dropColumn('formation_id');
                }
            });
        }

        Schema::dropIfExists('niveau_tranches');
        Schema::dropIfExists('niveau_tarifs');
        Schema::dropIfExists('niveaux');
        Schema::dropIfExists('formations');
    }
}

