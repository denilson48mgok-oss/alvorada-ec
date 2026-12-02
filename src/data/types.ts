// Tipos dos JSONs de src/data/. Fotos: null até a diretoria enviar .webp para public/media/ (usar withBase).

export type Era = 'pioneiros' | 'anos-80-90' | 'tetra' | 'retomada';

export interface Clube {
  nome: string;
  sigla: string;
  cidade: string;
  estado: string;
  cnpj: string;
  enderecoSede: string;
  estadio: string;
  cores: string[];
  estrelas: number;
  lema: string;
  presidenteAtual: string;
  faixaEtariaConvenio: string;
  hino: { cantoTorcida: string; refrao: string };
  mapaUrl: string;
  fomento: { convenioMunicipal: string; leiAldirBlanc: string };
  /** [PENDENTE DIRETORIA] string vazia = ocultar o ícone/link correspondente */
  contatos: { whatsappNumero: string; instagramUrl: string; email: string; notaAgente: string };
}

export interface Diretoria {
  gestao: string;
  membros: { nome: string; cargo: string; nota: string }[];
}

export interface EstrelaTubalVilela {
  estrela: number; // 1..7
  labelCurto: string;
  titulo: string;
  ano: string; // texto: 1970s não têm ano exato documentado
  adversario: string | null;
  placar: string | null;
  local: string | null;
  resumo: string;
  destaque: string;
}

export interface Titulos {
  estrelasTubalVilela: EstrelaTubalVilela[];
  outrosTitulos: { periodo: string; competicao: string; resumo: string }[];
}

export interface Ata {
  id: string;
  codigo: string;
  era: Era;
  eraLabel: string;
  ano: number;
  titulo: string;
  placar: string | null; // null = marco sem placar documentado
  resumo: string;
  fichaCompleta: { local: string; contexto: string; protagonistas: string[]; textoAta: string };
  foto: string | null;
  fotoAlt?: string;
}

export interface Citacao { texto: string; autor: string; contexto: string }

export interface Idolo {
  nome: string;
  iniciais: string;
  grupo: 'Liderança Eterna' | 'Pioneiros 1960–1980' | 'Era do Tetra 1980–2000s' | 'Nova Geração 2025–2026';
  papel: string;
  era: Era;
  nota?: string;
  foto: string | null;
  fotoAlt?: string;
}

export interface Causo {
  id: string;
  codigo: string;
  titulo: string;
  subtitulo: string;
  resumo: string;
  detalheCompleto: string;
  escalacao?: string[];
}

export interface Memoria { citacoes: Citacao[]; idolos: Idolo[]; causos: Causo[] }

export interface Metrica { valor: number; prefixo?: string; sufixo?: string; label: string }

export interface Pilar {
  slug: 'adulto' | 'base' | 'horizontes';
  abaLabel: string;
  kicker: string;
  titulo: string;
  descricao: string;
  destaques: string[];
  metricas: Metrica[];
}

export interface PerfilInscricao {
  slug: 'base-9-17' | 'adulto' | 'novas-modalidades' | 'patrocinador' | 'acervo-historico';
  label: string;
  descricao: string;
  campoExtraLabel: string;
  campoExtraPlaceholder: string;
  campoExtraRequired: boolean;
}

export interface Retomada {
  pilares: Pilar[];
  placarResumo: { jogos: number; vitorias: number; empates: number; derrotas: number; serie: string; adversarioDestaque: string };
  proximoCompromisso: { status: string; local: string; observacao: string };
  perfisInscricao: PerfilInscricao[];
  faq: { pergunta: string; resposta: string }[];
}

export interface TemporadaAtual {
  ano: number;
  kicker: string;
  tituloSecao: string;
  subtitulo: string;
  adulto: {
    statusBadge: string;
    vitorias: number;
    empates: number;
    derrotas: number;
    golsMarcados: number;
    ultimoJogo: string;
    proximoCompromisso: string;
  };
  base: {
    statusBadge: string;
    destaque: string;
    revelacoes: string;
  };
  modalidades: string[];
}

export interface Capitulo { titulo: string; tempo: string; segundos: number }

export interface Podcast {
  titulo: string;
  youtubeId: string;
  url: string;
  canal: string;
  dataPublicacao: string;
  duracaoTotal: string;
  fomento: string;
  capitulos: Capitulo[];
}
