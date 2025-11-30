exports.up = function (knex) {
    return knex.schema.createTable("alunos", (table) => {
        table.increments("id").primary();
        table.string("nome").notNullable();
        table.string("telefone").notNullable();
        table.date("vencimento").notNullable(); // dia do pagamento
        table.decimal("valor", 10, 2).notNullable(); // valor do plano
        table.boolean("pago").defaultTo(false); // status do pagamento
    });
};

exports.down = function (knex) {
    return knex.schema.dropTable("alunos");
};
