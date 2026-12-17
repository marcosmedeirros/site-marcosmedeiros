<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
// Cron da Hostinger, a cada 15 minutos:  php /home/<usuario>/domains/<site>/public_html/controlevida/scripts/lembretes.php
// Manda o lembrete da manhã, o da noite e o resumo de domingo, cada um uma vez por dia.
require dirname(__DIR__) . '/server/push.php';
ini_set('display_errors', 'stderr');
foreach (cv_push_tick() as [$user, $what, $res]) echo date('c'), " $what ", json_encode($res), "\n";
