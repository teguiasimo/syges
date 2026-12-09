<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Modèle représentant une Section éducative (sous-système linguistique ou technique).
 *
 * Exemples : Section Francophone (fr), Section Anglophone (en), Section Technique.
 *
 * @property int $id
 * @property int $etablissement_id
 * @property string $code
 * @property string $nom
 * @property string|null $nom_en
 * @property string $langue
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Etablissement $etablissement
 * @property-read Collection<int, Cycle> $cycles
 */
class Section extends Model
{
    use HasFactory;

    /**
     * Les attributs assignables en masse.
     *
     * @var list<string>
     */
    protected $fillable = [
        'etablissement_id',
        'code',
        'nom',
        'nom_en',
        'langue',
    ];

    /**
     * Relation plusieurs-à-un vers l'Établissement parent.
     */
    public function etablissement(): BelongsTo
    {
        return $this->belongsTo(Etablissement::class);
    }

    /**
     * Relation un-à-plusieurs vers les cycles pédagogiques.
     */
    public function cycles(): HasMany
    {
        return $this->hasMany(Cycle::class)->orderBy('ordre');
    }
}
