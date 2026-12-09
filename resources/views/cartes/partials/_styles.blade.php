{{--
    Feuille de styles unifiée pour les Cartes d'Identité Scolaires SYGES (format ISO CR-80 : 86 mm × 53,5 mm).
    Partagée par : planche_recto, planche_verso, planche_recto_verso et badge_unitaire.
    Assure une fidélité géométrique stricte et une occupation verticale complète (~100 %).
--}}
<style>
    * {
        box-sizing: border-box;
        margin: 0;
        padding: 0;
    }

    body {
        font-family: 'DejaVu Sans', sans-serif;
        color: #0f172a;
        background-color: #ffffff;
        margin: 0;
        padding: 0;
    }

    /* =====================================================================
     * GRILLE PLANCHE A4 PORTRAIT (210 mm × 297 mm) : 10 CARTES (2 × 5)
     * Marges horizontales symétriques (14 mm / 14 mm) pour alignement duplex exact
     * ===================================================================== */
    .a4-sheet {
        width: 210mm;
        padding: 6.5mm 14mm 0 14mm;
        page-break-after: always;
        position: relative;
    }

    .a4-sheet:last-child {
        page-break-after: auto;
    }

    .sheet-header-meta {
        position: absolute;
        top: 1.8mm;
        left: 14mm;
        right: 14mm;
        font-size: 5pt;
        color: #64748b;
        text-transform: uppercase;
        letter-spacing: 0.4pt;
    }

    .sheet-grid {
        width: 182mm;
        border-collapse: collapse;
    }

    .sheet-row-spacer td {
        height: 3.4mm;
        padding: 0;
        border: none;
        font-size: 1pt;
        line-height: 1pt;
    }

    .grid-cell {
        width: 86mm;
        height: 53.5mm;
        padding: 0;
        vertical-align: top;
        position: relative;
    }

    .grid-gutter {
        width: 10mm;
        padding: 0;
        border: none;
    }

    /* =====================================================================
     * CONTENEUR CARTE CR-80 (86 mm × 53,5 mm)
     * ===================================================================== */
    .card-box {
        width: 86mm;
        height: 53.5mm;
        position: relative;
        overflow: hidden;
        background-color: #ffffff;
        border: 0.35pt solid #94a3b8;
    }

    .card-box.is-unit {
        border: none;
    }

    /* Traits de coupe discrets aux 4 coins (planches A4 massicotables) */
    .crop-wrap {
        position: relative;
        width: 86mm;
        height: 53.5mm;
    }

    .crop-tl-h, .crop-tl-v,
    .crop-tr-h, .crop-tr-v,
    .crop-bl-h, .crop-bl-v,
    .crop-br-h, .crop-br-v {
        position: absolute;
        background-color: #94a3b8;
    }

    .crop-tl-h { top: 0; left: -2.2mm; width: 1.7mm; height: 0.25pt; }
    .crop-tl-v { top: -2.2mm; left: 0; width: 0.25pt; height: 1.7mm; }
    .crop-tr-h { top: 0; right: -2.2mm; width: 1.7mm; height: 0.25pt; }
    .crop-tr-v { top: -2.2mm; right: 0; width: 0.25pt; height: 1.7mm; }
    .crop-bl-h { bottom: 0; left: -2.2mm; width: 1.7mm; height: 0.25pt; }
    .crop-bl-v { bottom: -2.2mm; left: 0; width: 0.25pt; height: 1.7mm; }
    .crop-br-h { bottom: 0; right: -2.2mm; width: 1.7mm; height: 0.25pt; }
    .crop-br-v { bottom: -2.2mm; right: 0; width: 0.25pt; height: 1.7mm; }

    /* =====================================================================
     * RECTO — EN-TÊTE BILINGUE & LOGO (0.6 mm → 12.0 mm)
     * ===================================================================== */
    .recto-header {
        position: absolute;
        top: 0.6mm;
        left: 1.2mm;
        right: 1.2mm;
        height: 11.2mm;
        z-index: 3;
    }

    .hdr-table {
        width: 100%;
        height: 11.2mm;
        border-collapse: collapse;
    }

    .hdr-col {
        width: 39.5%;
        text-align: center;
        vertical-align: middle;
        padding: 0 0.6mm;
    }

    .hdr-logo-col {
        width: 21%;
        text-align: center;
        vertical-align: middle;
        padding: 0;
    }

    .hdr-logo-img {
        max-width: 15.5mm;
        max-height: 10.6mm;
        width: auto;
        height: auto;
        display: block;
        margin: 0 auto;
    }

    .hdr-rep {
        font-size: 3.45pt;
        font-weight: bold;
        color: #0f172a;
        line-height: 1.15;
        letter-spacing: 0.1pt;
    }

    .hdr-motto {
        font-size: 2.55pt;
        font-style: italic;
        color: #334155;
        line-height: 1.15;
        margin-bottom: 0.3mm;
    }

    .hdr-min {
        font-size: 2.85pt;
        font-weight: bold;
        color: #0f172a;
        line-height: 1.12;
        text-transform: uppercase;
    }

    .hdr-sub {
        font-size: 2.65pt;
        font-weight: bold;
        color: #1e293b;
        line-height: 1.12;
        text-transform: uppercase;
        margin-top: 0.2mm;
    }

    /* =====================================================================
     * RECTO — NOM DE L'ÉTABLISSEMENT (11.7 mm → 15.6 mm)
     * ===================================================================== */
    .recto-school-name {
        position: absolute;
        top: 11.7mm;
        left: 1.5mm;
        right: 1.5mm;
        height: 3.8mm;
        padding-top: 0.7mm;
        line-height: 1.1;
        text-align: center;
        font-family: 'DejaVu Sans', sans-serif;
        font-weight: bold;
        text-transform: uppercase;
        color: #0f172a;
        white-space: nowrap;
        overflow: hidden;
        letter-spacing: 0.12pt;
        z-index: 3;
    }

    /* =====================================================================
     * RECTO — BANDEAU TITRE & DRAPEAU CAMEROUN SVG (16.0 mm → 22.7 mm)
     * Positionnement absolu (évite les écarts table-layout de DomPDF)
     * ===================================================================== */
    .recto-banner {
        position: absolute;
        top: 16.0mm;
        left: 0;
        right: 0;
        height: 6.7mm;
        border-top: 0.6pt solid #0f172a;
        border-bottom: 0.6pt solid #0f172a;
        z-index: 4;
    }

    .banner-flag-img {
        position: absolute;
        top: 0.3mm;
        left: 2.2mm;
        width: 9.0mm;
        height: 5.7mm;
        display: block;
        border: 0.25pt solid #0f172a;
    }

    .banner-title-text {
        position: absolute;
        top: 0;
        left: 12.2mm;
        right: 1.6mm;
        height: 6.3mm;
        padding-top: 1.45mm;
        line-height: 1.05;
        text-align: center;
        font-family: 'DejaVu Serif', serif;
        font-size: 8.1pt;
        font-weight: bold;
        color: #ffffff;
        letter-spacing: 0.3pt;
        text-transform: uppercase;
        white-space: nowrap;
    }

    /* =====================================================================
     * RECTO — ZONE CORPS (22.8 mm → 53.5 mm = 30.7 mm)
     * ===================================================================== */
    .recto-body {
        position: absolute;
        top: 22.8mm;
        left: 0;
        right: 0;
        bottom: 0;
        height: 30.7mm;
        background-color: #ffffff;
        overflow: hidden;
    }

    /* Fond pastel doux derrière la zone des informations (style André Wouking) */
    .recto-info-wash {
        position: absolute;
        top: 4.1mm;
        left: 24.4mm;
        right: 0;
        bottom: 0;
        z-index: 0;
        border-top-left-radius: 1.8mm;
    }

    /* Frise décorative en vague SVG au bas du Recto */
    .recto-frieze-img {
        position: absolute;
        left: 0;
        bottom: 0;
        width: 86mm;
        height: 4.8mm;
        display: block;
        z-index: 1;
    }

    /* Photo d'identité portrait généreuse à gauche */
    .recto-photo-frame {
        position: absolute;
        top: 1.4mm;
        left: 1.8mm;
        width: 21.6mm;
        height: 26.2mm;
        background-color: #f1f5f9;
        border: 0.45pt solid #cbd5e1;
        overflow: hidden;
        text-align: center;
        z-index: 3;
    }

    .recto-photo-img {
        width: 21.6mm;
        height: 26.2mm;
        object-fit: cover;
        display: block;
    }

    .recto-photo-empty {
        padding-top: 11.4mm;
        line-height: 1.2;
        font-size: 6pt;
        font-weight: bold;
        color: #94a3b8;
        letter-spacing: 0.5pt;
    }

    /* Année scolaire dynamique centrée sous le bandeau (hors du bandeau !) */
    .recto-year {
        position: absolute;
        top: 0.6mm;
        left: 24.4mm;
        right: 1.4mm;
        height: 3.4mm;
        padding-top: 0.45mm;
        line-height: 1.1;
        text-align: center;
        font-family: 'DejaVu Serif', serif;
        font-size: 6.1pt;
        font-weight: bold;
        color: #162a5c;
        letter-spacing: 0.25pt;
        text-transform: uppercase;
        white-space: nowrap;
        z-index: 3;
    }

    /* Cachet officiel en filigrane (sous le texte pour préserver 100 % de lisibilité) */
    .recto-stamp-wrap {
        position: absolute;
        right: 2.0mm;
        bottom: 7.4mm;
        width: 16.5mm;
        height: 16.5mm;
        text-align: center;
        z-index: 2;
    }

    .recto-stamp-img {
        max-width: 16.5mm;
        max-height: 16.5mm;
        width: auto;
        height: auto;
        display: block;
        margin: 0 auto;
    }

    /* Signature manuscrite du chef d'établissement */
    .recto-sign-wrap {
        position: absolute;
        right: 1.8mm;
        bottom: 7.0mm;
        width: 19.5mm;
        height: 7.8mm;
        text-align: center;
        z-index: 4;
    }

    .recto-sign-img {
        max-width: 19.5mm;
        max-height: 7.8mm;
        width: auto;
        height: auto;
        display: block;
        margin: 0 auto;
    }

    /* Grille 6 champs dédiés (1 information par ligne, deux-points alignés) */
    .recto-fields {
        position: absolute;
        top: 4.5mm;
        left: 25.2mm;
        width: 59.3mm;
        z-index: 3;
    }

    .fields-table {
        width: 59.3mm;
        border-collapse: collapse;
    }

    .fields-table td {
        padding: 0;
        height: 3.2mm;
        line-height: 1.15;
        vertical-align: middle;
        white-space: nowrap;
        overflow: hidden;
    }

    .fld-lbl {
        width: 13.5mm;
        font-size: 5.2pt;
        font-weight: normal;
        color: #1e293b;
        text-align: left;
    }

    .fld-sep {
        width: 2.0mm;
        font-size: 5.2pt;
        font-weight: bold;
        color: #1e293b;
        text-align: center;
    }

    .fld-val {
        width: 43.8mm;
        font-weight: bold;
        text-align: left;
    }

    .val-matricule {
        font-family: 'DejaVu Sans Mono', monospace;
        font-size: 5.15pt;
        color: #b91c1c;
        letter-spacing: 0.15pt;
    }

    .val-name {
        color: #162a5c;
        font-family: 'DejaVu Serif', serif;
    }

    .val-birth {
        color: #162a5c;
    }

    .val-classe {
        font-size: 5.55pt;
        color: #dc2626;
    }

    .val-phone {
        font-size: 5.45pt;
        color: #15803d;
    }

    .val-sexe {
        font-size: 5.55pt;
        color: #dc2626;
    }

    /* Nom complet du chef d'établissement juste au-dessus de la frise vague à droite */
    .recto-chef-name {
        position: absolute;
        right: 1.9mm;
        bottom: 4.8mm;
        max-width: 34mm;
        text-align: right;
        font-size: 4.55pt;
        font-weight: bold;
        color: #0f172a;
        white-space: nowrap;
        overflow: hidden;
        z-index: 5;
    }

    /* =====================================================================
     * VERSO — HARMONISÉ AVEC LE MODÈLE UNIFORME SYGES
     * ===================================================================== */
    .verso-top-accent {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 1.6mm;
        z-index: 3;
    }

    .verso-header {
        position: absolute;
        top: 2.5mm;
        left: 2.5mm;
        right: 2.5mm;
        height: 10.6mm;
        text-align: center;
        border-bottom: 0.45pt solid #cbd5e1;
        z-index: 2;
    }

    .verso-school-name {
        font-family: 'DejaVu Serif', serif;
        font-weight: bold;
        text-transform: uppercase;
        line-height: 1.15;
        white-space: nowrap;
        overflow: hidden;
        margin-top: 0.6mm;
    }

    .verso-contact {
        font-size: 4.7pt;
        font-weight: bold;
        color: #334155;
        margin-top: 0.9mm;
        white-space: nowrap;
        overflow: hidden;
    }

    .verso-watermark {
        position: absolute;
        top: 14.5mm;
        left: 27mm;
        width: 32mm;
        height: 29mm;
        text-align: center;
        opacity: 0.10;
        z-index: 0;
    }

    .verso-watermark img {
        max-width: 30mm;
        max-height: 28mm;
        width: auto;
        height: auto;
        display: block;
        margin: 0 auto;
    }

    .verso-body {
        position: absolute;
        top: 14.2mm;
        left: 3.0mm;
        right: 3.0mm;
        height: 30.2mm;
        z-index: 2;
    }

    .verso-table {
        width: 80mm;
        height: 30.2mm;
        border-collapse: collapse;
    }

    .verso-left-col {
        width: 53mm;
        vertical-align: middle;
        padding-right: 2.8mm;
        text-align: left;
    }

    .verso-right-col {
        width: 27mm;
        vertical-align: middle;
        text-align: center;
    }

    .verso-pill-id {
        display: inline-block;
        background-color: #f1f5f9;
        border: 0.4pt solid #cbd5e1;
        border-radius: 1mm;
        padding: 0.7mm 1.8mm;
        font-size: 4.8pt;
        font-weight: bold;
        color: #162a5c;
        margin-bottom: 1.8mm;
    }

    .verso-notice {
        font-size: 4.75pt;
        color: #334155;
        line-height: 1.38;
        font-style: italic;
        margin-bottom: 2.0mm;
    }

    .verso-emergency {
        display: inline-block;
        background-color: #fef2f2;
        border: 0.4pt solid #fecaca;
        border-radius: 1mm;
        padding: 0.8mm 1.8mm;
        font-size: 4.85pt;
        font-weight: bold;
        color: #b91c1c;
    }

    .verso-qr-box {
        width: 21.8mm;
        height: 21.8mm;
        margin: 0 auto;
        padding: 1.0mm;
        background-color: #ffffff;
        border: 0.5pt solid #cbd5e1;
        text-align: center;
    }

    .verso-qr-img {
        width: 19.6mm;
        height: 19.6mm;
        display: block;
    }

    .verso-qr-label {
        font-size: 3.6pt;
        font-weight: bold;
        color: #475569;
        text-transform: uppercase;
        letter-spacing: 0.35pt;
        margin-top: 0.9mm;
    }

    .verso-footer {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        height: 7.4mm;
        padding-top: 1.9mm;
        line-height: 1.1;
        text-align: center;
        font-family: 'DejaVu Serif', serif;
        font-size: 6.2pt;
        font-weight: bold;
        color: #ffffff;
        letter-spacing: 0.4pt;
        white-space: nowrap;
        overflow: hidden;
        z-index: 3;
    }
</style>
