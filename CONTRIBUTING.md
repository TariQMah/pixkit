# Contributing to PixKit

English first, Portuguese below. By participating you agree to the [Code of Conduct](./CODE_OF_CONDUCT.md).

## Ways to help

- Pick an issue labeled `good first issue` or `help wanted` (see [ISSUES.md](./ISSUES.md) for a starter list).
- Add a failing test before changing CRC, EMV field order or key formatting. Do not invent "official" Bacen payloads — cite the manual section or the library file you copied the vector from.
- Keep the public API of `pixkit-br` stable unless the issue says otherwise.
- Remember: this project is **not a PSP** and must not start calling bank or DICT APIs without a clearly scoped design discussion.

## Development setup

```bash
git clone <this-repo>
cd pixkit
npm ci
npm run lint
npm test
npm run build
node dist/cli.js generate --key 123e4567-e12b-12d1-a456-426655440000 --name "Fulano de Tal" --city BRASILIA
```

Node.js 20+ is required. Format with `npm run format` if the linter complains about style.

## Pull requests

- Target `main`.
- Keep the change focused. Include tests for new behavior.
- Update the README when you add a CLI flag, MCP tool or key type.
- Do not publish the package or push tags unless you are a maintainer.

## Reporting security issues

If you believe you found a security problem in payload generation or parsing, please open a GitHub issue without including real customer keys or production credentials, or contact the maintainers privately if a contact is listed in the repository.

---

# Como contribuir (português)

Ao participar, você concorda com o [Código de Conduta](./CODE_OF_CONDUCT.md).

- Escolha uma issue `good first issue` ou `help wanted` (lista inicial em [ISSUES.md](./ISSUES.md)).
- Inclua um teste que falhe antes de alterar CRC, ordem de campos EMV ou formatação de chaves. Não invente payloads "oficiais" do Bacen — cite a seção do manual ou o arquivo da biblioteca de onde o vetor foi copiado.
- Este projeto **não é um PSP** e não deve passar a chamar APIs de banco ou do DICT sem uma discussão de desenho.

O fluxo é o mesmo da seção em inglês: `npm ci && npm run lint && npm test && npm run build`.
