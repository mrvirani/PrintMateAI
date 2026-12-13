# PrintMate AI — Architectural & Product Decisions

| ID | Decision | Status | Rationale |
|:---|:---|:---|:---|
| **D-001** | Product name is PrintMate AI | Approved | Consistent branding and mission. |
| **D-002** | Web-first product using Next.js + TypeScript | Approved | High performance, instant accessibility, zero install for users. |
| **D-003** | STL is the only upload format in MVP | Approved | Binary and ASCII STL covers 95%+ initial hobbyist/maker 3D files. |
| **D-004** | No printer, backend, auth or payments in Phase 1 | Approved | 100% browser-local processing protects privacy and allows zero operating server costs. |
| **D-005** | AI generation is deferred until after core inspection workflow | Approved | Core validation must be solid before introducing AI workflows. |
| **D-006** | Real physical validation will use external slicers & print partners | Approved | Distinguish measured geometry vs machine slicer estimates. |
| **D-007** | Plain Three.js with React Canvas Controller Hook | Approved | Deterministic memory management and buffer disposal without React Fiber reconciliation overhead. |
