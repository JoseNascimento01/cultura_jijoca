<?php
/**
 * Layout de Entidade substituído pelo Front-end React (Vite) + HTML5 + CSS3
 */
$this->addRequestedEntityToJs($entity ? $entity->className : null, $entity ? $entity->id : null);
$this->part('react-spa', $render_data);
