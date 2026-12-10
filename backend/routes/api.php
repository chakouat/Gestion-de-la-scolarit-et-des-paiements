<?php

use App\Http\Controllers\Api\AccountController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\FeeController;
use App\Http\Controllers\Api\FormationController;
use App\Http\Controllers\Api\InstallmentController;
use App\Http\Controllers\Api\NiveauController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\ReceiptController;
use App\Http\Controllers\Api\ReminderController;
use App\Http\Controllers\Api\ScheduleController;
use App\Http\Controllers\Api\StudentController;
use App\Http\Controllers\Api\StudentPortalController;
use Illuminate\Support\Facades\Route;

// 1. Routes publiques
Route::get('/status', function () {
    return response()->json([
        'status' => 'success',
        'application' => 'Nexoria - Scolarité & Paiements',
        'phase' => 4,
        'backend' => 'Laravel 12 (API REST)',
        'timestamp' => now()->toIso8601String(),
    ]);
});

Route::post('/login', [AuthController::class, 'login']);
Route::post('/auto-login', [AuthController::class, 'autoLogin']);
Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
Route::post('/verify-reset-token', [AuthController::class, 'verifyResetToken']);
Route::post('/reset-password', [AuthController::class, 'resetPassword']);
Route::post('/verify-activation-token', [AuthController::class, 'verifyActivationToken']);
Route::post('/activate-account', [AuthController::class, 'activateAccount']);

// 2. Routes protégées par authentification Sanctum
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::match(['put', 'post'], '/profile', [AuthController::class, 'updateProfile']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // -------------------------------------------------------------
    // ESPACE ADMINISTRATEUR (role:administrateur)
    // -------------------------------------------------------------
    Route::middleware('role:administrateur')->prefix('admin')->group(function () {
        Route::get('/check', function () {
            return response()->json([
                'status' => 'success',
                'message' => 'Accès autorisé à l\'espace Administrateur.',
            ]);
        });

        // Tableau de bord & KPIs
        Route::get('/dashboard/overview', [DashboardController::class, 'overview']);

        // Formations & Niveaux (FormationController & NiveauController)
        Route::get('/formations', [FormationController::class, 'index']);
        Route::post('/formations', [FormationController::class, 'store']);
        Route::get('/formations/{id}', [FormationController::class, 'show']);
        Route::put('/formations/{id}', [FormationController::class, 'update']);
        Route::delete('/formations/{id}', [FormationController::class, 'destroy']);
        Route::patch('/formations/{id}/toggle-status', [FormationController::class, 'toggleStatus']);
        Route::get('/formations/{id}/niveaux', [FormationController::class, 'niveaux']);

        Route::get('/niveaux', [NiveauController::class, 'index']);
        Route::post('/niveaux', [NiveauController::class, 'store']);
        Route::get('/niveaux/{id}', [NiveauController::class, 'show']);
        Route::put('/niveaux/{id}', [NiveauController::class, 'update']);
        Route::delete('/niveaux/{id}', [NiveauController::class, 'destroy']);
        Route::patch('/niveaux/{id}/toggle-status', [NiveauController::class, 'toggleStatus']);

        // Gestion des étudiants (StudentController)
        Route::get('/students', [StudentController::class, 'index']);
        Route::post('/students', [StudentController::class, 'store']);
        Route::get('/students/{id}', [StudentController::class, 'show']);
        Route::put('/students/{id}', [StudentController::class, 'update']);
        Route::delete('/students/{id}', [StudentController::class, 'destroy']);
        Route::patch('/students/{id}/toggle-status', [StudentController::class, 'toggleStatus']);
        Route::post('/students/{id}/resend-activation', [StudentController::class, 'resendActivation']);

        // Gestion des frais de scolarité (FeeController)
        Route::get('/fees', [FeeController::class, 'index']);
        Route::get('/fees/by-formation-niveau', [FeeController::class, 'byFormationAndNiveau']);
        Route::post('/fees', [FeeController::class, 'store']);
        Route::get('/fees/{id}', [FeeController::class, 'show']);
        Route::put('/fees/{id}', [FeeController::class, 'update']);
        Route::delete('/fees/{id}', [FeeController::class, 'destroy']);

        // Gestion des échéanciers (ScheduleController)
        Route::get('/schedules', [ScheduleController::class, 'index']);
        Route::get('/schedules/prepare-student', [ScheduleController::class, 'prepareStudent']);
        Route::post('/schedules', [ScheduleController::class, 'store']);
        Route::get('/schedules/{id}', [ScheduleController::class, 'show']);
        Route::delete('/schedules/{id}', [ScheduleController::class, 'destroy']);

        // Suivi des échéances (InstallmentController)
        Route::get('/installments', [InstallmentController::class, 'index']);
        Route::get('/installments/{id}', [InstallmentController::class, 'show']);

        // Gestion des paiements (PaymentController)
        Route::get('/payments', [PaymentController::class, 'index']);
        Route::post('/payments', [PaymentController::class, 'store']);
        Route::get('/payments/{id}', [PaymentController::class, 'show']);

        // Gestion des reçus officiels (ReceiptController)
        Route::get('/receipts', [ReceiptController::class, 'index']);
        Route::get('/receipts/{id}', [ReceiptController::class, 'show']);

        // Gestion des relances d'échéances (ReminderController)
        Route::get('/reminders', [ReminderController::class, 'index']);
        Route::post('/reminders/send', [ReminderController::class, 'send']);

        // Gestion des comptes utilisateurs (AccountController)
        Route::get('/accounts', [AccountController::class, 'index']);
        Route::post('/accounts', [AccountController::class, 'store']);
        Route::patch('/accounts/{id}/toggle-status', [AccountController::class, 'toggleStatus']);
        Route::post('/accounts/{id}/reset-password', [AccountController::class, 'resetPassword']);
        Route::post('/accounts/{id}/resend-activation', [AccountController::class, 'resendActivation']);
    });

    // -------------------------------------------------------------
    // ESPACE ÉTUDIANT (role:etudiant)
    // -------------------------------------------------------------
    Route::middleware('role:etudiant')->prefix('student')->group(function () {
        Route::get('/check', function () {
            return response()->json([
                'status' => 'success',
                'message' => 'Accès autorisé à l\'espace Étudiant.',
            ]);
        });

        Route::get('/profile', [StudentPortalController::class, 'profile']);
        Route::get('/financial-overview', [StudentPortalController::class, 'financialOverview']);
        Route::get('/payments', [StudentPortalController::class, 'payments']);
    });
});
