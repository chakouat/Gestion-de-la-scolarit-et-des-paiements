<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Etudiant extends Model
{
    use HasFactory;

    protected $table = 'etudiants';

    protected $fillable = [
        'user_id',
        'formation_id',
        'niveau_id',
        'numero_etudiant',
        'filiere',
        'niveau',
        'annee_scolaire',
        'date_naissance',
        'sexe',
        'telephone',
        'adresse',
        'statut',
    ];

    protected $casts = [
        'date_naissance' => 'date',
    ];

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function formation()
    {
        return $this->belongsTo(Formation::class, 'formation_id');
    }

    public function niveauRelation()
    {
        return $this->belongsTo(Niveau::class, 'niveau_id');
    }

    public function echeanciers()
    {
        return $this->hasMany(Echeancier::class, 'etudiant_id');
    }

    public function paiements()
    {
        return $this->hasMany(Paiement::class, 'etudiant_id');
    }

    /**
     * Calcul du total des frais assignés
     */
    public function getTotalFraisAttribute(): float
    {
        return (float) $this->echeanciers()->sum('montant_total');
    }

    /**
     * Calcul du total des paiements validés
     */
    public function getTotalPayeAttribute(): float
    {
        return (float) $this->paiements()->where('statut', 'Validé')->sum('montant');
    }

    /**
     * Reste total à payer
     */
    public function getResteAPayerAttribute(): float
    {
        return max(0.00, $this->total_frais - $this->total_paye);
    }
}
