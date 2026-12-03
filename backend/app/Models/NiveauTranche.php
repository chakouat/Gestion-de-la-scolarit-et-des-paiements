<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class NiveauTranche extends Model
{
    use HasFactory;

    protected $table = 'niveau_tranches';

    protected $fillable = [
        'niveau_tarif_id',
        'numero_tranche',
        'montant',
        'date_echeance',
    ];

    protected $casts = [
        'numero_tranche' => 'integer',
        'montant' => 'decimal:2',
        'date_echeance' => 'date',
    ];

    public function tarif()
    {
        return $this->belongsTo(NiveauTarif::class, 'niveau_tarif_id');
    }
}

