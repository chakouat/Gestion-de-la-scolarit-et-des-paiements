<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class NiveauTarif extends Model
{
    use HasFactory;

    protected $table = 'niveau_tarifs';

    protected $fillable = [
        'niveau_id',
        'montant_total',
        'type_paiement',
        'nombre_tranches',
        'annee_scolaire',
    ];

    protected $casts = [
        'montant_total' => 'decimal:2',
        'nombre_tranches' => 'integer',
    ];

    public function niveau()
    {
        return $this->belongsTo(Niveau::class, 'niveau_id');
    }

    public function tranches()
    {
        return $this->hasMany(NiveauTranche::class, 'niveau_tarif_id')->orderBy('numero_tranche', 'asc');
    }
}

