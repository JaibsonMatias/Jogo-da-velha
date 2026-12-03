-- CreateTable
CREATE TABLE `Partida` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `jogadorXId` INTEGER NOT NULL,
    `jogadorOId` INTEGER NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'AGUARDANDO_OPONENTE',
    `tabuleiro` VARCHAR(191) NOT NULL DEFAULT '.........',
    `turno` VARCHAR(191) NOT NULL DEFAULT 'X',
    `vencedorId` INTEGER NULL,
    `criadaEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizadaEm` DATETIME(3) NOT NULL,
    INDEX `Partida_status_idx`(`status`),
    INDEX `Partida_jogadorXId_idx`(`jogadorXId`),
    INDEX `Partida_jogadorOId_idx`(`jogadorOId`),
    PRIMARY KEY (`id`),
    CONSTRAINT `Partida_jogadorXId_fkey` FOREIGN KEY (`jogadorXId`) REFERENCES `usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `Partida_jogadorOId_fkey` FOREIGN KEY (`jogadorOId`) REFERENCES `usuario`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Jogada` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `partidaId` INTEGER NOT NULL,
    `jogadorId` INTEGER NOT NULL,
    `simbolo` VARCHAR(191) NOT NULL,
    `posicao` INTEGER NOT NULL,
    `criadaEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX `Jogada_jogadorId_idx`(`jogadorId`),
    UNIQUE INDEX `Jogada_partidaId_posicao_key`(`partidaId`, `posicao`),
    PRIMARY KEY (`id`),
    CONSTRAINT `Jogada_partidaId_fkey` FOREIGN KEY (`partidaId`) REFERENCES `Partida`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `Jogada_jogadorId_fkey` FOREIGN KEY (`jogadorId`) REFERENCES `usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `usuario` ADD UNIQUE INDEX `usuario_username_key`(`username`);
