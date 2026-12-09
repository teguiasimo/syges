{{--
    Badge Individuel Unitaire — Format ISO CR-80 exact (86 mm × 53,5 mm).
    Page 1 : RECTO. Page 2 : VERSO.
    Idéal pour imprimante à cartes PVC (Fargo, Evolis, Zebra) ou contrôle unitaire HD.
--}}
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Badge Scolaire — {{ $carte['matricule'] }}</title>
    <style>
        @page {
            size: 86mm 53.5mm;
            margin: 0;
        }
        .unit-page {
            width: 86mm;
            height: 53.5mm;
            overflow: hidden;
            page-break-after: always;
        }
        .unit-page:last-child {
            page-break-after: auto;
        }
    </style>
    @include('cartes.partials._styles')
</head>
<body>
    <div class="unit-page">
        @include('cartes.partials._recto', ['c' => $carte, 'isUnit' => true])
    </div>
    <div class="unit-page">
        @include('cartes.partials._verso', ['c' => $carte, 'isUnit' => true])
    </div>
</body>
</html>
