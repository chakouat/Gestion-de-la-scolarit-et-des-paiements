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
        if (Schema::hasTable('etudiants') && !Schema::hasColumn('etudiants', 'annee_scolaire')) {
            Schema::table('etudiants', function (Blueprint $table) {
                $table->string('annee_scolaire', 20)->nullable()->after('niveau')->default('2026-2027');
            });
        }

        if (Schema::hasTable('users') && !Schema::hasColumn('users', 'must_change_password')) {
            Schema::table('users', function (Blueprint $table) {
                $table->boolean('must_change_password')->default(false)->after('is_active');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('etudiants') && Schema::hasColumn('etudiants', 'annee_scolaire')) {
            Schema::table('etudiants', function (Blueprint $table) {
                $table->dropColumn('annee_scolaire');
            });
        }

        if (Schema::hasTable('users') && Schema::hasColumn('users', 'must_change_password')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('must_change_password');
            });
        }
    }
};
