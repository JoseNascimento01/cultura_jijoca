import React from 'react';
import { Link } from 'react-router-dom';

const FAQS = [
  {
    q: 'O que é o Mapa da Cultura?',
    a: 'É a plataforma livre e colaborativa do Ministério da Cultura para mapeamento de agentes, espaços, eventos e projetos culturais e gestão completa de editais e oportunidades culturais.',
  },
  {
    q: 'Como me inscrever em um edital ou oportunidade?',
    a: 'Acesse a aba "Oportunidades" no menu superior, escolha o edital desejado, clique em "Acessar" e depois em "Fazer Inscrição neste Edital".',
  },
  {
    q: 'Como cadastrar um Agente, Espaço, Evento ou Projeto?',
    a: 'Você pode criar novos registros tanto diretamente nas páginas de busca (botão "Criar ...") quanto dentro do seu Painel de Controle.',
  },
];

export default function FaqPage() {
  return (
    <div className="mc-container" style={{ padding: '2rem 1.25rem 4rem' }}>
      <nav className="mc-breadcrumb" style={{ padding: 0, marginBottom: '1.5rem' }}>
        <Link to="/">Início</Link>
        <span>/</span>
        <strong>Dúvidas Frequentes (FAQ)</strong>
      </nav>

      <div className="entity-section-card">
        <h1 style={{ fontSize: '1.85rem', fontWeight: 800, marginBottom: '0.5rem' }}>
          Dúvidas Frequentes
        </h1>
        <p style={{ color: 'var(--mc-gray-700)', marginBottom: '1.5rem' }}>
          Confira as respostas para as principais dúvidas sobre o uso do Mapa da Cultura.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {FAQS.map((item, idx) => (
            <details
              key={idx}
              open={idx === 0}
              style={{
                padding: '1rem 1.25rem',
                border: '1px solid var(--mc-gray-200)',
                borderRadius: 'var(--mc-radius-sm)',
                background: 'var(--mc-gray-100)',
              }}
            >
              <summary style={{ fontWeight: 700, cursor: 'pointer' }}>{item.q}</summary>
              <p style={{ marginTop: '0.65rem', color: 'var(--mc-gray-700)' }}>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}

