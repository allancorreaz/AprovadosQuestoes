Coloque aqui arquivos `.json` com o formato:

```json
{
  "exams": [
    {
      "id": "orgao-cargo-ano",
      "title": "Titulo da prova",
      "board": "Cebraspe",
      "organization": "ABIN",
      "year": 2026,
      "targetRoles": ["Agente de Inteligencia"]
    }
  ],
  "questions": [
    {
      "id": "ABIN2026-Q001",
      "examId": "orgao-cargo-ano",
      "board": "Cebraspe",
      "organization": "ABIN",
      "year": 2026,
      "targetRoles": ["Agente de Inteligencia"],
      "subject": "Portugues",
      "topic": "Interpretacao de textos",
      "subtopic": "Inferencia",
      "difficulty": "media",
      "statement": "Texto da questao",
      "options": [
        { "id": "A", "text": "Correto" },
        { "id": "B", "text": "Errado" }
      ],
      "answer": "A",
      "commentary": "Comentario objetivo"
    }
  ]
}
```

Depois rode `npm run build:data` para gerar um consolidado.
