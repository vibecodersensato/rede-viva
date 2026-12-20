export const TOTAL_BATIDAS = 30;
export const LIMITE_ESPERA_BATIDAS = 5;
export const ALCANCE_ANTENA = 2;

export const TIPOS_PREDIO = {
  CENTRAL: 'central',
  CASA: 'casa',
  ESCOLA: 'escola',
  HOSPITAL: 'hospital'
};

export const TIPOS_PECA = {
  CABO_COMUM: 'cabo-comum',
  FIBRA: 'fibra',
  ROTEADOR: 'roteador',
  ANTENA: 'antena'
};

export const DEMANDA_POR_BATIDA = {
  [TIPOS_PREDIO.CENTRAL]: 0,
  [TIPOS_PREDIO.CASA]: 1,
  [TIPOS_PREDIO.ESCOLA]: 3,
  [TIPOS_PREDIO.HOSPITAL]: 3
};

export const PRIORIDADE_PREDIO = {
  [TIPOS_PREDIO.HOSPITAL]: 3,
  [TIPOS_PREDIO.ESCOLA]: 2,
  [TIPOS_PREDIO.CASA]: 1
};

export const CUSTO_PECA = {
  [TIPOS_PECA.CABO_COMUM]: 1,
  [TIPOS_PECA.FIBRA]: 3,
  [TIPOS_PECA.ROTEADOR]: 5,
  [TIPOS_PECA.ANTENA]: 8
};

export const CAPACIDADE_PECA = {
  [TIPOS_PECA.CABO_COMUM]: 2,
  [TIPOS_PECA.FIBRA]: 6,
  [TIPOS_PECA.ROTEADOR]: Infinity,
  [TIPOS_PECA.ANTENA]: 3
};

export const CAPACIDADE_CENTRAL = Infinity;

export const ESTRELAS_MAXIMO = 3;
