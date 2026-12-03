<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Formation extends Model
{
    use HasFactory;

    protected $table = 'formations';

    protected $fillable = [
        'nom',
        'description',
        'statut',
    ];

    /**
     * Niveaux rattachés à cette formation
     */
    public function niveaux()
    {
        return $this->hasMany(Niveau::class, 'formation_id');
    }

    /**
     * Niveaux actifs
     */
    public function niveauxActifs()
    {
        return $this->hasMany(Niveau::class, 'formation_id')->where('statut', 'Active');
    }

    /**
     * Étudiants inscrits
     */
    public function etudiants()
    {
        return $this->hasMany(Etudiant::class, 'formation_id');
    }
}

