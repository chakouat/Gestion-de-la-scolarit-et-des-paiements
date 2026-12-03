<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class FraisScolarite extends Model
{
    use HasFactory;

    protected $table = 'frais_scolarite';

    protected $fillable = [
        'formation_id',
        'niveau_id',
        'libelle',
        'montant',
        'annee_scolaire',
        'description',
        'statut',
    ];

    protected $casts = [
        'montant' => 'decimal:2',
    ];

    public function formation()
    {
        return $this->belongsTo(Formation::class, 'formation_id');
    }

    public function niveau()
    {
        return $this->belongsTo(Niveau::class, 'niveau_id');
    }

    public function echeanciers()
    {
        return $this->hasMany(Echeancier::class, 'frais_scolarite_id');
    }
}
