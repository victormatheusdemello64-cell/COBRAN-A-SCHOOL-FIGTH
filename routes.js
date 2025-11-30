const express = require("express");
const router = express.Router();
const db = require("./database"); // seu knex instance

// Listar todos os alunos
router.get("/alunos", async (req, res) => {
    try {
        const alunos = await db("alunos").select("*");
        return res.json(alunos);
    } catch (error) {
        return res.status(500).json({ error: "Erro ao listar alunos" });
    }
});

// Buscar aluno por id
router.get("/alunos/:id", async (req, res) => {
    const { id } = req.params;
    try {
        const aluno = await db("alunos").where({ id }).first();
        if (!aluno) return res.status(404).json({ error: "Aluno não encontrado" });
        return res.json(aluno);
    } catch (error) {
        return res.status(500).json({ error: "Erro ao buscar aluno" });
    }
});

// Cadastrar aluno
router.post("/alunos", async (req, res) => {
    const { nome, telefone, vencimento, valor } = req.body;

    try {
        const [id] = await db("alunos").insert({
            nome,
            telefone,
            vencimento,
            valor,
            pago: false
        });

        return res.status(201).json({ id });
    } catch (error) {
        return res.status(500).json({ error: "Erro ao cadastrar aluno" });
    }
});

// Atualizar aluno
router.put("/alunos/:id", async (req, res) => {
    const { id } = req.params;
    const dados = req.body;

    try {
        const updated = await db("alunos").where({ id }).update(dados);
        if (!updated) return res.status(404).json({ error: "Aluno não encontrado" });
        return res.json({ message: "Aluno atualizado" });
    } catch (error) {
        return res.status(500).json({ error: "Erro ao atualizar aluno" });
    }
});

// Marcar como pago e avançar vencimento para próximo mês (mensalidade)
router.put("/alunos/:id/pagar", async (req, res) => {
    const { id } = req.params;

    try {
        // busca o aluno atual
        const aluno = await db("alunos").where({ id }).first();
        if (!aluno) return res.status(404).json({ error: "Aluno não encontrado" });

        // pega vencimento (espera formato YYYY-MM-DD)
        const vencStr = aluno.vencimento;
        const vencData = new Date(vencStr + "T00:00:00");

        // calcula próximo mês preservando dia quando possível
        const dia = vencData.getDate();
        const mes = vencData.getMonth(); // 0-11
        const ano = vencData.getFullYear();

        // novo mês
        const novo = new Date(ano, mes + 1, 1); // primeiro do próximo mês
        // tenta setar o dia desejado — se o mês não tiver esse dia (ex: 31 fev), Date ajusta pra mês seguinte,
        // então definimos como o menor entre o último dia do mês e o dia desejado:
        const ultimoDiaMes = new Date(novo.getFullYear(), novo.getMonth() + 1, 0).getDate();
        const diaFinal = Math.min(dia, ultimoDiaMes);
        novo.setDate(diaFinal);

        const novoVencStr = novo.toISOString().split("T")[0];

        // atualiza vencimento e marca pago = true
        await db("alunos").where({ id }).update({
            vencimento: novoVencStr,
            pago: true
        });

        return res.json({
            message: "Pagamento registrado e vencimento atualizado",
            novoVencimento: novoVencStr
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: "Erro ao registrar pagamento" });
    }
});

// Deletar aluno
router.delete("/alunos/:id", async (req, res) => {
    const { id } = req.params;

    try {
        const deleted = await db("alunos").where({ id }).del();
        if (!deleted) return res.status(404).json({ error: "Aluno não encontrado" });
        return res.json({ message: "Aluno removido" });
    } catch (error) {
        return res.status(500).json({ error: "Erro ao remover aluno" });
    }
});

module.exports = router;

