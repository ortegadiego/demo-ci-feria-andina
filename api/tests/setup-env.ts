/** Corre antes de cada archivo de test: aísla la base de prueba de la de desarrollo. */
process.env.PGDATABASE ??= 'feria_test';
