<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Niveau extends Model
{
    use HasFactory;

    protected $table = 'niveaux';

    protected $fillable = [
        'formation_id',
        'nom',
        'statut',
    ];

    public function formation()
    {
        return $this->belongsTo(Formation::class, 'formation_id');
    }

    public function tarif()
    {
        return $this->hasOne(NiveauTarif::class, 'niveau_id');
    }

    public function etudiants()
    {
        return $this->hasMany(Etudiant::class, 'niveau_id');
    }
}

