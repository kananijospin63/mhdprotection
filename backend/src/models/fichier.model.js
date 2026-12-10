// Fichiers téléversés (images) stockés en base.
//
// Le disque d'un conteneur est éphémère : un redéploiement efface tout ce qui a
// été téléversé, et les cartes du site affichent alors une image cassée. Les
// octets sont donc conservés dans PostgreSQL, qui survit aux déploiements et
// migre avec la base.
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

class Fichier extends Model {}

Fichier.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    // Nom public du fichier, utilisé dans l'URL `/uploads/<nom>`.
    nom: {
      type: DataTypes.STRING(160),
      allowNull: false,
      unique: true,
      validate: { notEmpty: { msg: 'Le nom du fichier est obligatoire.' } },
    },
    typeMime: {
      type: DataTypes.STRING(60),
      allowNull: false,
      validate: { notEmpty: { msg: 'Le type MIME est obligatoire.' } },
    },
    taille: { type: DataTypes.INTEGER, allowNull: false },
    // `bytea` en PostgreSQL : quelques centaines de Ko par image au maximum.
    donnees: { type: DataTypes.BLOB, allowNull: false },
  },
  {
    sequelize,
    modelName: 'Fichier',
    tableName: 'fichiers',
    underscored: true,
    updatedAt: false,
  }
);

export default Fichier;
