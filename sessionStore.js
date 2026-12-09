// Stockage des sessions dans SQLite (via Sequelize) au lieu de la mémoire :
// les sessions survivent ainsi aux redémarrages du serveur (nodemon).
const session = require("express-session");
const { DataTypes, Op } = require("sequelize");

class SequelizeStore extends session.Store {
    constructor(sequelize) {
        super();
        this.Session = sequelize.define("Session", {
            sid: { type: DataTypes.STRING, primaryKey: true },
            data: { type: DataTypes.TEXT, allowNull: false },
            expires: { type: DataTypes.DATE, allowNull: false },
        });
        // Nettoyage des sessions expirées toutes les 15 minutes
        setInterval(() => this.Session.destroy({ where: { expires: { [Op.lt]: new Date() } } }).catch(() => {}), 15 * 60 * 1000).unref();
    }

    expiration(sess) {
        return sess.cookie?.expires ? new Date(sess.cookie.expires) : new Date(Date.now() + 24 * 60 * 60 * 1000);
    }

    get(sid, cb) {
        this.Session.findByPk(sid)
            .then((ligne) => {
                if (!ligne || ligne.expires < new Date()) return cb(null, null);
                cb(null, JSON.parse(ligne.data));
            })
            .catch(cb);
    }

    set(sid, sess, cb = () => {}) {
        this.Session.upsert({ sid, data: JSON.stringify(sess), expires: this.expiration(sess) })
            .then(() => cb(null))
            .catch(cb);
    }

    touch(sid, sess, cb = () => {}) {
        this.Session.update({ expires: this.expiration(sess) }, { where: { sid } })
            .then(() => cb(null))
            .catch(cb);
    }

    destroy(sid, cb = () => {}) {
        this.Session.destroy({ where: { sid } })
            .then(() => cb(null))
            .catch(cb);
    }
}

module.exports = SequelizeStore;
