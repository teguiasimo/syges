{{--
    Partial Blade partagé — Face RECTO de la carte d'identité scolaire SYGES (86 mm × 53,5 mm).
    Variables attendues :
    - $c (array) : Données normalisées retournées par CarteScolaireController::preparerDonneesCarte().
    - $isUnit (bool, optionnel) : true pour un badge CR-80 unitaire (sans traits de coupe ni bordure externe).
--}}
@php($unitMode = $isUnit ?? false)
<div class="card-box {{ $unitMode ? 'is-unit' : '' }}">
    {{-- 1. En-tête républicain bilingue officiel (FR / Logo central / EN) --}}
    <div class="recto-header">
        <table class="hdr-table">
            <tr>
                <td class="hdr-col">
                    <div class="hdr-rep">RÉPUBLIQUE DU CAMEROUN</div>
                    <div class="hdr-motto">Paix – Travail – Patrie</div>
                    <div class="hdr-min">{{ $c['ministere_fr'] }}</div>
                    @if(! empty($c['sous_tutelle_fr']))
                        <div class="hdr-sub">{{ $c['sous_tutelle_fr'] }}</div>
                    @endif
                </td>
                <td class="hdr-logo-col">
                    @if(! empty($c['logo_base64']))
                        <img src="{{ $c['logo_base64'] }}" class="hdr-logo-img" alt="Logo">
                    @endif
                </td>
                <td class="hdr-col">
                    <div class="hdr-rep">REPUBLIC OF CAMEROON</div>
                    <div class="hdr-motto">Peace – Work – Fatherland</div>
                    <div class="hdr-min">{{ $c['ministere_en'] }}</div>
                    @if(! empty($c['sous_tutelle_en']))
                        <div class="hdr-sub">{{ $c['sous_tutelle_en'] }}</div>
                    @endif
                </td>
            </tr>
        </table>
    </div>

    {{-- 2. Nom officiel de l'établissement (taille auto-adaptée) --}}
    <div class="recto-school-name" style="font-size: {{ $c['etablissement_nom_size_pt'] }}pt;">
        {{ $c['etablissement_nom'] }}
    </div>

    {{-- 3. Bandeau titre coloré avec drapeau camerounais SVG (étoile jaune centrée optiquement) --}}
    <div class="recto-banner" style="background-color: {{ $c['couleur_bandeau'] }};">
        <img src="{{ $c['flag_svg_base64'] }}" class="banner-flag-img" alt="CM">
        <div class="banner-title-text">{{ $c['labels']['banner_title'] }}</div>
    </div>

    {{-- 4. Zone corps : Photo, Année dynamique, 6 lignes dédiées, Cachet filigrane, Signature, Frise vague --}}
    <div class="recto-body">
        {{-- Voile pastel doux derrière la zone d'informations --}}
        <div class="recto-info-wash" style="background-color: {{ $c['couleur_fond_infos'] }};"></div>

        {{-- Frise décorative en vague au bas de la carte --}}
        <img src="{{ $c['frieze_svg_base64'] }}" class="recto-frieze-img" alt="">

        {{-- Photo d'identité portrait --}}
        <div class="recto-photo-frame">
            @if(! empty($c['photo_base64']))
                <img src="{{ $c['photo_base64'] }}" class="recto-photo-img" alt="Photo">
            @else
                <div class="recto-photo-empty">{{ $c['labels']['photo_placeholder'] }}</div>
            @endif
        </div>

        {{-- Année scolaire dynamique centrée sous le bandeau --}}
        <div class="recto-year">
            {{ $c['labels']['school_year'] }} {{ $c['annee_nom'] }}
        </div>

        {{-- Cachet officiel en filigrane (uniquement si configuré et activé pour les cartes) --}}
        @if(! empty($c['cachet_base64']))
            <div class="recto-stamp-wrap" style="opacity: {{ $c['cachet_opacite'] }};">
                <img src="{{ $c['cachet_base64'] }}" class="recto-stamp-img" alt="Cachet">
            </div>
        @endif

        {{-- 6 champs d'identité : strictement 1 information par ligne --}}
        <div class="recto-fields">
            <table class="fields-table">
                <colgroup>
                    <col style="width: 13.5mm;">
                    <col style="width: 2.0mm;">
                    <col style="width: 43.8mm;">
                </colgroup>
                <tr>
                    <td class="fld-lbl" style="width: 13.5mm;">{{ $c['labels']['matricule'] }}</td>
                    <td class="fld-sep" style="width: 2.0mm;">:</td>
                    <td class="fld-val val-matricule" style="width: 43.8mm; font-size: {{ $c['matricule_size_pt'] ?? 5.15 }}pt;">{{ $c['matricule'] }}</td>
                </tr>
                <tr>
                    <td class="fld-lbl" style="width: 13.5mm;">{{ $c['labels']['nom'] }}</td>
                    <td class="fld-sep" style="width: 2.0mm;">:</td>
                    <td class="fld-val val-name" style="width: 43.8mm; font-size: {{ $c['nom_complet_size_pt'] }}pt;">{{ $c['nom_complet'] }}</td>
                </tr>
                <tr>
                    <td class="fld-lbl" style="width: 13.5mm;">{{ $c['labels']['naissance'] }}</td>
                    <td class="fld-sep" style="width: 2.0mm;">:</td>
                    <td class="fld-val val-birth" style="width: 43.8mm; font-size: {{ $c['naissance_size_pt'] }}pt;">{{ $c['naissance_texte'] }}</td>
                </tr>
                <tr>
                    <td class="fld-lbl" style="width: 13.5mm;">{{ $c['labels']['classe'] }}</td>
                    <td class="fld-sep" style="width: 2.0mm;">:</td>
                    <td class="fld-val val-classe" style="width: 43.8mm;">{{ $c['classe_nom'] }}</td>
                </tr>
                <tr>
                    <td class="fld-lbl" style="width: 13.5mm;">{{ $c['labels']['direction'] }}</td>
                    <td class="fld-sep" style="width: 2.0mm;">:</td>
                    <td class="fld-val val-phone" style="width: 43.8mm;">{{ $c['telephone_direction'] }}</td>
                </tr>
                <tr>
                    <td class="fld-lbl" style="width: 13.5mm;">{{ $c['labels']['sexe'] }}</td>
                    <td class="fld-sep" style="width: 2.0mm;">:</td>
                    <td class="fld-val val-sexe" style="width: 43.8mm;">{{ $c['sexe'] }}</td>
                </tr>
            </table>
        </div>

        {{-- Signature manuscrite du chef d'établissement (uniquement si configurée et activée) --}}
        @if(! empty($c['signature_base64']))
            <div class="recto-sign-wrap">
                <img src="{{ $c['signature_base64'] }}" class="recto-sign-img" alt="Signature">
            </div>
        @endif

        {{-- Nom dynamique du chef d'établissement aligné en bas à droite --}}
        <div class="recto-chef-name">
            {{ $c['nom_chef'] }}
        </div>
    </div>
</div>
