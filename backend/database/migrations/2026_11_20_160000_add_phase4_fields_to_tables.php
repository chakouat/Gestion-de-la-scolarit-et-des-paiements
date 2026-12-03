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
        // 1. Enrichissement de la table users
        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'is_active')) {
                $table->boolean('is_active')->default(true)->after('role');
            }
            if (!Schema::hasColumn('users', 'activation_token')) {
                $table->string('activation_token', 80)->nullable()->unique()->after('is_active');
            }
            if (!Schema::hasColumn('users', 'activation_expires_at')) {
                $table->timestamp('activation_expires_at')->nullable()->after('activation_token');
            }
        });

        // 2. Enrichissement de la table etudiants
        Schema::table('etudiants', function (Blueprint $table) {
            if (!Schema::hasColumn('etudiants', 'date_naissance')) {
                $table->date('date_naissance')->nullable()->after('niveau');
            }
            if (!Schema::hasColumn('etudiants', 'sexe')) {
                $table->string('sexe', 10)->nullable()->after('date_naissance');
            }
            if (!Schema::hasColumn('etudiants', 'telephone')) {
                $table->string('telephone', 30)->nullable()->after('sexe');
            }
            if (!Schema::hasColumn('etudiants', 'adresse')) {
                $table->text('adresse')->nullable()->after('telephone');
            }
            if (!Schema::hasColumn('etudiants', 'statut')) {
                $table->string('statut', 20)->default('actif')->after('adresse');
            }
        });

        // 3. Enrichissement de la table paiements
        Schema::table('paiements', function (Blueprint $table) {
            if (!Schema::hasColumn('paiements', 'mode_paiement')) {
                $table->string('mode_paiement', 30)->default('virement')->after('montant');
            }
            if (!Schema::hasColumn('paiements', 'note')) {
                $table->text('note')->nullable()->after('statut');
            }
        });

        // 4. Enrichissement de la table frais_scolarite
        Schema::table('frais_scolarite', function (Blueprint $table) {
            if (!Schema::hasColumn('frais_scolarite', 'statut')) {
                $table->string('statut', 20)->default('actif')->after('description');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('frais_scolarite', function (Blueprint $table) {
            $table->dropColumn(['statut']);
        });

        Schema::table('paiements', function (Blueprint $table) {
            $table->dropColumn(['mode_paiement', 'note']);
        });

        Schema::table('etudiants', function (Blueprint $table) {
            $table->dropColumn(['date_naissance', 'sexe', 'telephone', 'adresse', 'statut']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['is_active', 'activation_token', 'activation_expires_at']);
        });
    }
};
