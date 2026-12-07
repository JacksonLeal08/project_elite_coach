import { supabase } from './supabase';

export interface CatalogExercise {
  name: string;
  category:
    | 'Pernas'
    | 'Glúteo'
    | 'Peito'
    | 'Costas'
    | 'Ombros'
    | 'Braços'
    | 'Abdômen'
    | 'Cardio'
    | 'Outros';
  description: string;
}

export const DEFAULT_EXERCISE_CATALOG: CatalogExercise[] = [
  // Pernas
  {
    name: 'Agachamento Livre',
    category: 'Pernas',
    description:
      'Pés afastados na largura dos ombros, tronco firme e descida controlada mantendo os joelhos alinhados com a ponta dos pés.',
  },
  {
    name: 'Leg Press 45°',
    category: 'Pernas',
    description:
      'Apoie lombar e quadril totalmente no banco. Desça a plataforma de forma controlada sem tirar o quadril do encosto e empurre sem hiperestender os joelhos.',
  },
  {
    name: 'Cadeira Extensora',
    category: 'Pernas',
    description:
      'Ajuste o eixo do aparelho ao alinhamento do joelho. Estenda completamente com contração de 1 segundo no topo e retorno controlado.',
  },

  // Glúteo
  {
    name: 'Elevação Pélvica na Barra',
    category: 'Glúteo',
    description:
      'Apoie a região inferior das escápulas no banco, mantenha o queixo levemente recolhido e eleve o quadril contraindo fortemente os glúteos no topo.',
  },
  {
    name: 'Agachamento Búlgaro',
    category: 'Glúteo',
    description:
      'Pé de trás apoiado no banco e tronco levemente inclinado à frente para maior ênfase em glúteos. Desça com controle e suba empurrando pelo calcanhar.',
  },
  {
    name: 'Cadeira Abdutora',
    category: 'Glúteo',
    description:
      'Mantenha o tronco estável, abra os joelhos controlando a fase excêntrica e evite impulsos com a lombar.',
  },

  // Peito
  {
    name: 'Supino Reto com Barra',
    category: 'Peito',
    description:
      'Escápulas retraídas e pés firmes no chão. Desça a barra na linha média do peitoral com cotovelos em torno de 45° e empurre com controle.',
  },
  {
    name: 'Supino Inclinado com Halteres',
    category: 'Peito',
    description:
      'Banco entre 30° e 45°. Desça os halteres alongando bem a porção superior do peitoral e suba convergindo suavemente sem bater os pesos.',
  },
  {
    name: 'Crucifixo na Polia (Crossover)',
    category: 'Peito',
    description:
      'Mantenha leve semiflexão fixa nos cotovelos, feche os braços à frente do peito com foco na contração e controle o retorno.',
  },

  // Costas
  {
    name: 'Puxada Aberta Frontal',
    category: 'Costas',
    description:
      'Inicie o movimento deprimindo as escápulas e puxando os cotovelos em direção às costelas até a barra chegar próximo à clavícula.',
  },
  {
    name: 'Remada Curvada Pronada',
    category: 'Costas',
    description:
      'Coluna neutra e abdômen contraído. Puxe a barra em direção ao umbigo espremendo as escápulas e desça de forma controlada.',
  },
  {
    name: 'Remada Baixa Triângulo',
    category: 'Costas',
    description:
      'Tronco ereto sem balançar. Puxe o triângulo até o abdômen aproximando as escápulas e alongue os dorsais no retorno.',
  },

  // Ombros
  {
    name: 'Desenvolvimento Militar com Halteres',
    category: 'Ombros',
    description:
      'Core ativado e cotovelos levemente à frente do tronco. Empurre os halteres acima da cabeça sem arquear a lombar.',
  },
  {
    name: 'Elevação Lateral com Halteres',
    category: 'Ombros',
    description:
      'Braços com leve flexão, eleve lateralmente até a altura dos ombros conduzindo o movimento pelos cotovelos com descida lenta.',
  },
  {
    name: 'Crucifixo Inverso na Máquina',
    category: 'Ombros',
    description:
      'Peito apoiado no encosto, abra os braços focando no deltoide posterior sem encolher os trapézios.',
  },

  // Braços
  {
    name: 'Rosca Direta Barra W',
    category: 'Braços',
    description:
      'Cotovelos estabilizados ao lado do corpo. Flexione a barra até a contração máxima do bíceps e controle totalmente a descida.',
  },
  {
    name: 'Tríceps Corda na Polia',
    category: 'Braços',
    description:
      'Cotovelos fixos junto ao tronco. Estenda completamente os antebraços afastando as pontas da corda no final do movimento.',
  },
  {
    name: 'Rosca Martelo com Halteres',
    category: 'Braços',
    description:
      'Pegada neutra (palmas voltadas uma para a outra), trabalhando bíceps braquial e braquiorradial sem balanço de tronco.',
  },

  // Abdômen
  {
    name: 'Prancha Isométrica',
    category: 'Abdômen',
    description:
      'Antebraços apoiados, glúteos e abdômen firmes mantendo cabeça, tronco e quadril em linha reta durante toda a série.',
  },
  {
    name: 'Abdominal Supra na Polia (Crunch)',
    category: 'Abdômen',
    description:
      'Ajoelhado com corda atrás da cabeça, flexione a coluna torácica levando as costelas em direção ao quadril mantendo o quadril fixo.',
  },
  {
    name: 'Elevação de Pernas Suspenso',
    category: 'Abdômen',
    description:
      'Evite balanço do corpo; eleve os joelhos ou pernas estendidas realizando leve retroversão pélvica no topo.',
  },

  // Cardio
  {
    name: 'Esteira Inclinada (Zona 2)',
    category: 'Cardio',
    description:
      'Caminhada constante com inclinação moderada (6% a 10%) mantendo frequência cardíaca aeróbica estável e respiração controlada.',
  },
  {
    name: 'Bicicleta Ergométrica HIIT',
    category: 'Cardio',
    description:
      'Alterne tiros de alta intensidade (30s) com recuperação ativa leve (60s a 90s) conforme prescrição de condicionamento.',
  },
  {
    name: 'Remo Ergômetro',
    category: 'Cardio',
    description:
      'Sequência técnica: empurre primeiro com as pernas, incline levemente o tronco e finalize puxando o cabo ao esterno.',
  },

  // Outros
  {
    name: 'Mobilidade de Quadril 90/90',
    category: 'Outros',
    description:
      'Sentado com ambos os joelhos a 90°, alterne a rotação interna e externa do quadril mantendo a coluna alongada.',
  },
  {
    name: 'Alongamento Torácico em Rotação',
    category: 'Outros',
    description:
      'Em quatro apoios ou decúbito lateral, rotacione o tronco acompanhando a mão com o olhar para melhorar mobilidade torácica.',
  },
  {
    name: 'Liberação Miofascial com Rolo',
    category: 'Outros',
    description:
      'Deslize lentamente o rolo de espuma sobre quadríceps, glúteos e dorsais por 45 a 60 segundos por grupo muscular.',
  },
];

export async function seedDefaultExerciseLibrary(): Promise<{
  success: boolean;
  insertedCount: number;
  message: string;
}> {
  try {
    const { data: existing, error: fetchError } = await supabase
      .from('exercise_library')
      .select('name');

    if (fetchError) {
      throw new Error(fetchError.message);
    }

    const existingNames = new Set(
      (existing || []).map((item: { name: string }) => item.name.trim().toLowerCase())
    );

    const missingExercises = DEFAULT_EXERCISE_CATALOG.filter(
      (item) => !existingNames.has(item.name.trim().toLowerCase())
    );

    if (missingExercises.length === 0) {
      return {
        success: true,
        insertedCount: 0,
        message: 'Todos os 27 exercícios do catálogo inicial já estão cadastrados na Biblioteca.',
      };
    }

    const { error: insertError } = await supabase
      .from('exercise_library')
      .insert(missingExercises);

    if (insertError) {
      throw new Error(insertError.message);
    }

    return {
      success: true,
      insertedCount: missingExercises.length,
      message: `${missingExercises.length} exercício(s) de exemplo adicionados em todas as 9 modalidades!`,
    };
  } catch (err: any) {
    console.error('Error seeding exercise catalog:', err);
    return {
      success: false,
      insertedCount: 0,
      message: err?.message || 'Não foi possível carregar o catálogo inicial de exercícios.',
    };
  }
}
