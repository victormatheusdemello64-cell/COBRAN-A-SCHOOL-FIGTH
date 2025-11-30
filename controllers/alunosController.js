const db = require("../database");

module.exports = {
    async listar(req, res) {
        try {
            const alunos = await db("alunos").select("*");
            return res.json(alunos);
        } catch (error) {
            return res.status(500).json({ error: "Erro ao listar alunos" });
        }
    },

    async criar(req, res) {
        try {
            const { nome, telefone, vencimento, valor } = req.body;

            const [id] = await db("alunos").insert({
                nome,
                telefone,
                vencimento,
                valor,
                pago: false
            });

            return res.json({ id, message: "Aluno cadastrado com sucesso!" });
        } catch (error) {
            return res.status(500).json({ error: "Erro ao cadastrar aluno" });
        }
    },

    async atualizar(req, res) {
        try {
            const { id } = req.params;
            const dados = req.body;

            await db("alunos").where({ id }).update(dados);

            return res.json({ message: "Aluno atualizado com sucesso!" });
        } catch (error) {
            return res.status(500).json({ error: "Erro ao atualizar aluno" });
        }
    },

    async deletar(req, res) {
        try {
            const { id } = req.params;

            await db("alunos").where({ id }).del();

            return res.json({ message: "Aluno excluído com sucesso!" });
        } catch (error) {
            return res.status(500).json({ error: "Erro ao excluir aluno" });
        }
    }
};
