<?php
/**
 * Container HTML5 SPA para o Front-end React (Vite) mantendo o PHP como API
 * @var MapasCulturais\App $app
 * @var MapasCulturais\Themes\BaseV2\Theme $this
 */
$vite_dev_server = env('VITE_DEV_SERVER', '');
?>
<!DOCTYPE html>
<html lang="<?= $app->currentLCode ?? 'pt-BR' ?>" dir="ltr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <?php $this->printDocumentMeta(); ?>
    <title><?= $this->getTitle($entity ?? null) ?></title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
    <link rel="stylesheet" href="https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.css">
    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
    <script src="https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js"></script>
    <?php if (!$vite_dev_server): ?>
        <link rel="stylesheet" href="<?= $this->asset('react-dist/css/mapas-react.css', false) ?>">
    <?php endif; ?>
</head>
<body class="base-v2">
    <div id="root"></div>
    <?php $this->printJsObject(); ?>
    <?php if ($vite_dev_server): ?>
        <script type="module" src="<?= rtrim($vite_dev_server, '/') ?>/@vite/client"></script>
        <script type="module" src="<?= rtrim($vite_dev_server, '/') ?>/src/main.jsx"></script>
    <?php else: ?>
        <script type="module" src="<?= $this->asset('react-dist/js/mapas-react.js', false) ?>"></script>
    <?php endif; ?>
</body>
</html>

