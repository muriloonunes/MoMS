import {ImageSourcePropType} from "react-native";

export type SectionSource =
    | string
    | {
    label?: string;
    url: string;
};

export interface SectionData {
    sectionId: '1' | '2' | '3' | '4' | '5';
    code: string;
    period: string;
    title: string;
    introText: string;
    extraText?: string;
    coverImage?: ImageSourcePropType | { uri: string };
    steps: StoryStep[];
    sources?: SectionSource[];
}

export interface CameraPose {
    scale: number;   // 1 = imagem inteira, 2 = zoom 2x, etc.
    focusX: number;  // -0.5 (esquerda) até 0.5 (direita), 0 = centro
    focusY: number;  // -0.5 (topo) até 0.5 (base), 0 = centro
}

export interface DeviceCameraPose {
    desktop: CameraPose;
    mobile?: Partial<CameraPose>;
}

export type CameraConfig = CameraPose | DeviceCameraPose;

export type StepLayout = 'full-image' | 'split' | 'text-only'

export interface StoryStep {
    id: string;
    layout: StepLayout,
    sequenceId?: string;        // Agrupa passos consecutivos na mesma sequência visual (mesmo trocando de imagem)
    year?: string;
    title?: string;
    text: string;
    image?: ImageSourcePropType | { uri: string };
    imageCaption?: string;
    /** Descrição da imagem para leitores de tela (se ausente, usa `imageCaption` ou `title`). */
    imageAlt?: string;
    camera?: CameraConfig;
    imagePosition?: 'left' | 'right';
    imageFit?: 'contain' | 'cover';
    imageAspectRatio?: number;
    isBrazil: boolean;
}

export const SECOES: Record<string, SectionData> = {
    '1': {
        sectionId: '1',
        code: 'SEÇÃO 01',
        period: 'Antes de 1950',
        title: 'Primórdios da Computação',
        introText: 'A história da segurança começa muito antes do surgimento do computador. Na época, a maior questão era o desenvolvimento da criptografia, para que o que fosse segredo fosse ouvido apenas pelas pessoas certas.',
        extraText: 'A criptografia é usada para proteger mensagens desde a antiguidade. Nessa época, ela andava de mãos dadas com as atividades militares e a necessidade de escondê-las para que não fossem lidas pelo time errado.',
        coverImage: {uri: 'https://cryptoid.com.br/wp-content/uploads/2023/02/iStock-915391614.jpg'},
        steps: [
            {
                id: '1',
                layout: 'full-image',
                image: require('@/assets/images/cifra_cesar.svg'),
                imageAlt: 'Diagrama da cifra de César: o alfabeto é deslocado três casas, de modo que A vira D, B vira E e assim por diante.',
                text: 'Por volta de 100 a.C, o imperador romano Júlio César era conhecido por usar uma [[cifra-substituicao|cifra de substituição]] simples para transmitir mensagens ao generais do seu exército.',
                isBrazil: false
            },
            {
                id: '1.1',
                layout: 'full-image',
                image: require('@/assets/images/cifra_cesar.svg'),
                imageAlt: 'Diagrama da cifra de César: o alfabeto é deslocado três casas, de modo que A vira D, B vira E e assim por diante.',
                camera: {
                    desktop: {
                        scale: 1.3,
                        focusX: -0.5,
                        focusY: 0
                    },
                    mobile: {
                        scale: 2.4,
                        focusX: -0.45,
                        focusY: 0
                    }
                },
                text: 'Na cifra usada por César, cada letra avançava três casas no alfabeto: "A" se tornava "D", "B" se tornava "E", e assim por diante.',
                isBrazil: false
            },
            {
                id: '1.2',
                layout: 'full-image',
                image: require('@/assets/images/cifra_cesar.svg'),
                imageAlt: 'Diagrama da cifra de César: o alfabeto é deslocado três casas, de modo que A vira D, B vira E e assim por diante.',
                text: 'A cifra de César possuía um ponto fraco: como as trocas eram sempre iguais ("A" sempre se tornava "D"), era só contar as letras mais repetidas do texto para descobrir o segredo. Isso era conhecido como [[analise-frequencia|análise de frequência]]',
                isBrazil: false
            },
            {
                id: '2',
                layout: 'split',
                sequenceId: 'vigenere-tutorial',
                year: 'SÉCULO XVI',
                title: 'Cifra de Vigenère',
                image: {uri: 'https://upload.wikimedia.org/wikipedia/commons/9/9a/Vigen%C3%A8re_square_shading.svg'},
                imageAlt: 'Tabela de Vigenère: 26 alfabetos deslocados, um por linha, formando uma grade de letras.',
                camera: {scale: 1.0, focusX: 0, focusY: 0},
                text: 'Para contornar a [[analise-frequencia|análise de frequência]], surgiu a cifra de Vigenère. Ao invés de usar um único deslocamento, ela usava uma senha para variar a troca de cada letra. Por causa disso, ela ficou conhecida por três séculos como "le chiffre indéchiffrable" (a cifra indecifrável). ',
                isBrazil: false
            },
            {
                id: '2.1',
                layout: "split",
                sequenceId: 'vigenere-tutorial',
                title: 'Como Cifrar: Passo 1',
                image: {uri: 'https://upload.wikimedia.org/wikipedia/commons/9/9a/Vigen%C3%A8re_square_shading.svg'},
                imageAlt: 'Tabela de Vigenère: 26 alfabetos deslocados, um por linha, formando uma grade de letras.',
                camera: {scale: 1.0, focusX: 0, focusY: 0},
                text: 'Imagine que queremos criptografar a frase "ir para sul" usando a palavra-chave "meia". Primeiro, repetimos as letras da senha até ter a mesma quantidade de caracteres da mensagem. Nesse caso, a senha precisa ter 9 letras:\n\nMensagem: IR PARA SUL\nSenha:    MEIAMEIAM',
                isBrazil: false,
            },
            {
                id: '2.2',
                layout: "split",
                sequenceId: 'vigenere-tutorial',
                title: 'Como Cifrar: Passo 2',
                image: require('@/assets/images/vigenere-tutorial-completo.svg'),
                imageAlt: 'Passo a passo da cifragem de "ir para sul" com a palavra-chave "meia" na tabela de Vigenère.',
                text: 'Na grade, cruzamos a coluna da letra com a linha da letra da senha:\n\n- 1ª letra: coluna "I" + linha "M" = "U"\n- 2ª letra: coluna "R" + linha "E" = "V"',
                isBrazil: false,
            },
            {
                id: '2.3',
                layout: "split",
                sequenceId: 'vigenere-tutorial',
                title: 'Como Cifrar',
                image: require('@/assets/images/vigenere-tutorial-completo.svg'),
                imageAlt: 'Passo a passo da cifragem de "ir para sul" com a palavra-chave "meia" na tabela de Vigenère.',
                text: 'Também é possível usarmos as posições das letras no alfabeto para chegar nesse resultado.\n\nConsiderando A = 0, a posição da letra "I" é 8 e a posição da letra "M" é 12. Somando essas posições, obtemos 20. A letra na vigésima posição é "U".',
                isBrazil: false,
            },
            {
                id: '2.4',
                layout: "split",
                sequenceId: 'vigenere-tutorial',
                title: 'Como Cifrar: Resultado',
                image: {uri: 'https://upload.wikimedia.org/wikipedia/commons/9/9a/Vigen%C3%A8re_square_shading.svg'},
                imageAlt: 'Tabela de Vigenère: 26 alfabetos deslocados, um por linha, formando uma grade de letras.',
                camera: {scale: 1.0, focusX: 0, focusY: 0},
                text: 'Ao final, "ir para sul" se transforma em "uv xade aux". Repare no segredo: as duas letras "A" da palavra "para" viraram letras diferentes ("A" e "E"), embaralhando os padrões, diferente da cifra de César.',
                isBrazil: false,
            },
            {
                id: '2.5',
                layout: 'split',
                imagePosition: 'left',
                image: {uri: 'https://s2.glbimg.com/xLbZ_qMpUDRA35L6cxYbcnjqMOc=/e.glbimg.com/og/ed/f/original/2018/10/18/charles_babbage_1860.jpg'},
                imageAlt: 'Retrato de Charles Babbage, matemático inglês que quebrou a cifra de Vigenère no século XIX.',
                imageCaption: 'Charles Babbage',
                imageFit: "contain",
                text: 'Apesar disso, ela foi quebrada no século XIX por Charles Babbage e por [[friedrich-kasiski|Friedrich Kasiski]], ao notarem uma brecha: como a senha se repete, palavras iguais que caem sobre o mesmo trecho da senha geram sequências idênticas no texto cifrado. Medindo a distância entre essas repetições, dá pra descobrir o tamanho da senha, separar as letras que usaram o mesmo deslocamento e aplicar a análise de frequência.',
                isBrazil: false,
            },
            {
                id: '3',
                layout: 'text-only',
                imagePosition: 'left',
                title: 'A Guerra pelo Rádio',
                text: 'Na Primeira e na Segunda Guerra Mundial, as mensagens eram transmitidas via rádio e podiam ser interceptadas por qualquer um. Como o canal de comunicação era aberto, a segurança passou a depender totalmente da chave usada para criptografar o texto.',
                isBrazil: false,
            },
            {
                id: '3.1',
                layout: 'full-image',
                year: '1918',
                // image: {uri: 'https://upload.wikimedia.org/wikipedia/commons/c/c3/Enigma-Machine.jpg?utm_source=pt.wikipedia.org&utm_campaign=index&utm_content=original'},
                image: {uri: 'https://www.christies.com/-/jssmedia/images/features/articles/2024/12/guide-updates/collecting-guide-enigma-machines/enigma-machine-main.jpg?mw=2301&mh=1438&hash=74ef0fa22b03037c1dd064220fe5a81ed3355d57'},
                imageAlt: 'Máquina Enigma, equipamento alemão de criptografia com teclado, painel de lâmpadas e rotores.',
                imageFit: 'contain',
                imageCaption: 'Máquina Enigma',
                camera: {scale: 1.0, focusX: 0, focusY: -0.2},
                text: 'No final da Primeira Guerra, o engenheiro alemão [[arthur-scherbius|Arthur Scherbius]] criou a Máquina Enigma, que mecanizou a criptografia. Parecida com uma máquina de escrever, a Enigma era uma [[maquina-rotores|máquina de rotores]], em que os discos internos giravam em ritmos diferentes cada vez que uma tecla era pressionada, trocando todo o circuito elétrico para devolver a letra cifrada.',
                isBrazil: false,
            },
            {
                id: '3.2',
                layout: "full-image",
                image: {uri: 'https://www.christies.com/-/jssmedia/images/features/articles/2024/12/guide-updates/collecting-guide-enigma-machines/enigma-machine-main.jpg?mw=2301&mh=1438&hash=74ef0fa22b03037c1dd064220fe5a81ed3355d57'},
                imageAlt: 'Máquina Enigma, equipamento alemão de criptografia com teclado, painel de lâmpadas e rotores.',
                camera: {
                    desktop: {
                        scale: 1.6,
                        focusX: 0.1,
                        focusY: -0.1
                    },
                    mobile: {
                        scale: 3.5,
                        focusX: 0,
                        focusY: 0
                    }
                },
                text: 'No início, acreditava-se que era impossível descriptografar uma mensagem criada pela Enigma, já que a chave mudava todos os dias: dependia da escolha e da posição inicial dos rotores e das conexões de cabos da máquina, o que gerava quatrilhões de combinações possíveis.',
                isBrazil: false,
            },
            {
                id: '3.3',
                layout: 'split',
                image: {uri: 'https://features.diplomatmagazine.com/i-am-the-one-who-broke-the-enigma/assets/PfZMDmc1Cc/18-2560x3305.jpg'},
                imageAlt: 'Retrato de Marian Rejewski, matemático polonês que decifrou a Enigma.',
                imagePosition: 'right',
                imageFit: 'contain',
                imageCaption: 'Marian Rejewski',
                year: '1932',
                text: 'Entretanto, no final de 1932, o matemático polonês Marian Rejewski, junto com Jerzy Różycki e Henryk Zygalski, conseguiu decifrar o funcionamento das primeiras versões da Enigma. Usando a [[teoria-grupos|teoria dos grupos]], eles criaram a [[bomba-criptologica|Bomba criptológica]], que explorava uma erro humano no procedimento alemão: os operadores repetiam a chave da mensagem duas vezes no início de cada mensagem. Todo esse conhecimento foi depois compartilhado com os franceses e os britânicos.',
                isBrazil: false,
            },
            {
                id: '3.4',
                layout: 'split',
                image: {uri: 'https://upload.wikimedia.org/wikipedia/commons/f/f8/Alan_Turing_%281951%29.jpg?utm_source=pt.wikipedia.org&utm_campaign=imageinfo&utm_content=original'},
                imageAlt: 'Fotografia de Alan Turing em 1951.',
                imagePosition: "left",
                imageCaption: 'Alan Turing',
                year: '1940',
                text: 'Com a base obtida por Rejewski, [[alan-turing|Alan Turing]] e sua equipe britânica projetaram a [[bombe|Bombe]], uma versão melhorada da [[bomba-criptologica|Bomba criptológica]]. Ela testava milhares de combinação de rotores por minuto e funcionava por eliminação lógica, descartando qualquer combinação impossível. Isso permitiu decifrar as mensagens em grande escala e rapidamente, favorecendo os [[aliados|Aliados]].',
                isBrazil: false,
            },
            {
                id: '4',
                layout: 'full-image',
                imagePosition: "right",
                image: require('@/assets/images/mapa-bolivar.jpg'),
                imageAlt: 'Mapa com as redes de espionagem alemãs descobertas no Brasil durante a Operação Bolívar.',
                camera: {scale: 1.0, focusX: 0, focusY: 1},
                year: '1942 - 1944',
                title: 'Operação Bolívar',
                text: 'No território brasileiro, a inteligência alemã espalhou redes de espionagem clandestina pela América do Sul, na chamada Operação Bolívar. Do Brasil, o agente [[albert-engels|Albert Engels]] transmitia a Berlim mensagens cifradas revelando horários de navios, cargas para os [[aliados|Aliados]] e movimentações de tropas no Nordeste.',
                isBrazil: true,
            },
            {
                id: '4.1',
                layout: 'full-image',
                image: require('@/assets/images/mapa-bolivar.jpg'),
                imageAlt: 'Mapa com as redes de espionagem alemãs descobertas no Brasil durante a Operação Bolívar.',
                camera: {
                    desktop: {
                        scale: 1.5,
                        focusX: 0.5,
                        focusY: -0.5
                    },
                    mobile: {
                        scale: 3.7,
                        focusX: 0.45,
                        focusY: 0
                    }
                },
                year: '1944',
                text: 'Com apoio de [[radiogoniometria|radiogoniometria]] e serviços aliados, a polícia brasileira rastreou as ondas de rádio clandestinas e desfez os núcleos de espionagem. Na operação, transmissores, manuais de cifragens e tabelas de códigos numéricos foram apreendidos.',
                isBrazil: true,
            },
            {
                id: '5',
                layout: 'split',
                image: {uri: 'https://www.bletchleypark.org.uk/wp-content/uploads/2022/02/945x805_2_CU13-945x700.jpg'},
                imageAlt: 'Colossus nº 7, computador eletrônico britânico usado em Bletchley Park para decifrar mensagens do alto comando alemão.',
                imagePosition: "left",
                imageCaption: "Colossus No 7",
                year: '1945',
                title: 'Colossus',
                text: 'Enquanto a Enigma era usada nas linhas de frente da guerra, o alto comando usava a [[maquina-lorenz|máquina Lorenz]]. Ela era um sistema de 12 rotores em [[codigo-binario|código binário]] e muito mais complexa que a Enigma. Para vencê-la, o matemático [[max-newman|Max Newman]] e o engenheiro [[tommy-flowers|Tommy Flowers]] construíram o Colossus: usando [[valvulas-eletronicas|válvulas eletrônicas]] em vez de [[reles-mecanicos|relés mecânicos]], nascia o primeiro computador eletrônico digital programável da história.',
                isBrazil: false,
            },
            {
                id: '6',
                layout: 'text-only',
                year: '1949',
                title: 'A Criptografia Torna-se Ciência',
                text: 'Após a guerra, em 1949, [[claude-shannon|Claude Shannon]], inspirado pelas máquinas criadas para quebrar os códigos e por encontros com [[alan-turing|Alan Turing]], publicou o artigo "Communication Theory of Secrecy Systems", que fundou a criptografia moderna, e a transformou em um ramo da matemática.',
                isBrazil: false,
            },
        ],
        sources: [
            {
                label: 'Uma breve história da criptografia — Red Hat',
                url: 'https://www.redhat.com/pt-br/blog/brief-history-cryptography'
            },
            {
                label: 'Cifra de Vigenère — Wikipédia',
                url: 'https://pt.wikipedia.org/wiki/Cifra_de_Vigen%C3%A8re',
            },
            {
                label: 'Vigenère-Chiffre — Wikipédia',
                url: 'https://de.wikipedia.org/wiki/Vigen%C3%A8re-Chiffre'
            },
            {
                label: 'Enigma Machine — Wikipédia',
                url: 'https://en.wikipedia.org/wiki/Enigma_machine'
            },
            {
                label: 'Enigma Maschine — Wikipédia',
                url: 'https://de.wikipedia.org/wiki/Enigma_(Maschine)'
            },
            {
                label: 'Marian Rejewski — Wikipédia',
                url: 'https://en.wikipedia.org/wiki/Marian_Rejewski'
            },
            {
                label: 'Bomba (cryptography) — Wikipédia',
                url: 'https://en.wikipedia.org/wiki/Bomba_(cryptography)'
            },
            {
                label: 'Bombe — Wikipédia',
                url: 'https://en.wikipedia.org/wiki/Bombe'
            },
            {
                label: 'Tunny and Heath Robinson — The National Museum of Computing',
                url: 'https://www.tnmoc.org/tunny-heath-robinson'
            },
            {
                label: 'The untold story of Tommy and his team — Tommy Flowers Foundation',
                url: 'https://tommyflowers.org/the-untold-story-of-tommy-and-his-team/'
            },
            {
                label: '75 years since Colossus arrived at Bletchley',
                url: 'https://www.bletchleypark.org.uk/our-story/75-years-since-colossus-arrived-at-bletchley/'
            },
            {
                label: 'The Alan Turing Internet Scrapbook',
                url: 'https://www.turing.org.uk/scrapbook/ukusa.html'
            },
            {
                label: 'Os espiões nazistas que agiam no Brasil durante a Segunda Guerra — Aventuras na História',
                url: 'https://aventurasnahistoria.com.br/noticias/desventuras/os-espioes-nazistas-que-agiam-no-brasil-durante-a-segunda-guerra.phtml'
            },
        ],
    },
    '2': {
        sectionId: '2',
        code: 'SEÇÃO 02',
        period: '1950 – 1970',
        title: 'Fundação da Computação Moderna',
        coverImage: {uri: 'https://upload.wikimedia.org/wikipedia/commons/2/2f/Univac_I_Census_dedication.jpg?utm_source=en.wikipedia.org&utm_campaign=imageinfo&utm_content=original'},
        introText: 'Após a Segunda Guerra, as operações de criptografia foram bastante reduzidas, mas a necessidade de segurança continuou a crescer.',
        extraText: 'Os computadores deixaram de fazer parte apenas do contexto militar, e começaram a fazer parte das universidades e centros de pesquisa. Com isso, a preocupação com a segurança se expandiu para proteger os dados dentro das máquinas que se espalhavam pelo mundo.',
        steps: [
            {
                id: '1',
                sequenceId: 'neumann',
                layout: 'split',
                image: {uri: 'https://images.computerhistory.org/revonline/images/500004277-03-01.jpg?w=600'},
                imageAlt: 'John von Neumann e Robert Oppenheimer ao lado do computador IAS, no Instituto de Estudos Avançados de Princeton.',
                imageCaption: 'John von Neumann e Oppenheimer ao lado do computador IAS',
                imagePosition: 'left',
                year: '1949',
                title: 'O vírus antes do vírus',
                text: 'No mesmo ano em que [[claude-shannon|Claude Shannon]] fundou a criptografia moderna, o matemático [[john-von-neumann|John von Neumann]], em dezembro de 1949 e antes mesmo de existirem redes de computadores, formulou a teoria dos [[automatos-autorreplicantes|autômatos autorreplicantes]], que demonstrava matematicamente que programas seriam capazes de criar cópias de si mesmo em uma máquina.\n\nNa época, o estudo era puramente teórico, mas se tornou a base conceitual para todos os vírus e worms que surgiriam décadas depois.',
                isBrazil: false
            },
            {
                id: '2',
                layout: 'split',
                // image: {uri: 'https://assets.ibm.com/is/image/ibm/1953c_701withmanatconsole-copy:16x9?dpr=on%2C1.149999976158142&wid=1536&hei=864'},
                image: {uri: 'https://upload.wikimedia.org/wikipedia/commons/2/20/IBM_Electronic_Data_Processing_Machine_-_GPN-2000-001881.jpg?utm_source=en.wikipedia.org&utm_campaign=imageinfo&utm_content=original'},
                imageAlt: 'IBM 704, um dos primeiros computadores comerciais, ocupando uma sala inteira.',
                imagePosition: 'right',
                imageCaption: 'IBM 704, um dos primeiros computadores comerciais',
                title: 'Os primeiros computadores',
                text: 'Para entender porque a teoria de Von Neumann ainda não preocupava ninguém, bastava olhar para os primeiros [[mainframe|mainframes]] dos anos 50. Eles funcionavam por meio de [[processamento-lote|processamento em lote]] (batch processing). O usuário entregava uma pilha de [[cartao-perfurado|cartões perfurados]] a um operador, que os inseria na máquina para rodar um único programa por vez. Nesse cenário, a segurança era apenas física: era só trancar a porta da sala onde ficava o computador e controlar quem tinha acesso ao operador.',
                isBrazil: false
            },
            {
                id: '2.1',
                layout: 'split',
                image: {uri: 'https://assets.ibm.com/is/image/ibm/1966_june9_education_timesharing_pressreleases_box15?dpr=on%2C1.149999976158142&wid=1536&hei=1188'},
                imageAlt: 'Sala de aula com vários consoles de acesso compartilhado a um computador IBM.',
                imagePosition: "right",
                imageCaption: 'Sala de aula com vários consoles de acesso a um computador IBM',
                title: 'Time-Sharing',
                text: 'Isso mudou no início dos anos 60, com o surgimento do [[time-sharing|Time-Sharing]]. Essa tecnologia permitia que vários usuários acessassem o mesmo computador simultaneamente, através de terminais, sem interferir uns nos outros. Como várias pessoas poderiam dividir a mesma memória ao mesmo tempo, apenas trancar a porta da sala não funcionava. Era preciso impedir que um usuário lesse ou alterasse arquivos de forma indevida de outro.',
                isBrazil: false
            },
            {
                id: '3',
                sequenceId: 'senhas',
                layout: "split",
                image: {uri: 'https://galacticjourney.org/wp-content/uploads/2019/10/Corby_IBM_7090-1.jpg'},
                imageAlt: 'Fernando Corbató ao lado do computador IBM 7090 no MIT.',
                imageCaption: 'Fernando Corbató e o IBM 7090 no MIT',
                imagePosition: 'left',
                title: 'Primeiras senhas',
                text: 'Para resolver a questão do compartilhamento de máquinas, em 1961, o cientista [[fernando-corbato|Fernando Corbató]], do MIT, desenvolveu o [[ctss|Compatible Time-Sharing System (CTSS)]], o primeiro sistema operacional de tempo compartilhado da história, que limitava o uso do computador para cada pesquisador em um número de horas por semana. Esse controle de tempo era feito usando o primeiro sistema de login e senha da história da computação.',
                isBrazil: false
            },
            {
                id: '3.1',
                layout: "split",
                image: {uri: 'https://scontent.fgyn8-1.fna.fbcdn.net/v/t39.99422-6/914505477_1646732520191253_7280908978257509838_n.png?stp=dst-jpg_tt6&cstp=mx1200x675&ctp=s1200x675&_nc_cat=110&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=127cfc&_nc_ohc=Pi3LqCufkYIQ7kNvwGLxH-d&_nc_oc=AdrGXAzc81vbPfhoabXwyGgmkY9AVPugGjoGpyEgOCgyX3w3qGvIVVv6ONVqKCjkgqw&_nc_zt=14&_nc_ht=scontent.fgyn8-1.fna&_nc_gid=ZMR1ybqql_-iofmB6t6Skg&_nc_ss=7b389&oh=00_AQX2Kunq2OB5Chq2-NtTV3ncjbHASkxhKMgLavsLzgKMig&oe=6B13F04D'},
                imageAlt: 'Allan Scherr em sua estação de trabalho no MIT.',
                imageCaption: 'Allan Scherr em sua estação de trabalho do MIT',
                imagePosition: 'left',
                imageFit: "cover",
                text: 'No ano seguinte, em 1962, o pesquisador Allan Scherr, frustrado com o limite de 4 horas de uso que lhe foi concedido, encontrou uma brecha: descobriu que o arquivo mestre com as senhas ficava armazenado em [[texto-puro|texto puro]], sem nenhuma criptografia. Scherr imprimiu o arquivo inteiro em [[cartao-perfurado|cartões perfurados]], compartilhou as credenciais com colegas e chegou a invadir a conta de seu professor para deixar mensagens de brincadeira.',
                isBrazil: false
            },
            {
                id: '4',
                sequenceId: 'darwin',
                layout: "full-image",
                image: {uri: 'https://upload.wikimedia.org/wikipedia/commons/9/94/IBM_7090_computer.jpg?utm_source=en.wikipedia.org&utm_campaign=imageinfo&utm_content=original'},
                imageAlt: 'Computador IBM 7090, máquina em que o programa Darwin era executado.',
                imageCaption: 'IBM 7090, onde o Darwin rodava',
                title: 'Darwin e programas em combate',
                year: '1961',
                text: 'Na mesma época, nos laboratórios da Bell Labs, os engenheiros Victor Vyssotsky, Douglas McIlroy e Robert Morris, transformaram a teoria de [[john-von-neumann|Von Neumann]] em um jogo chamado [[jogo-darwin|Darwin]]. Nele, programas rivais eram carregados ao mesmo tempo na memória do computador com um único objetivo: fazer cópias de si mesmo e sobrecrever o código adversário até dominar o sistema.',
                isBrazil: false
            },
            {
                id: '4.1',
                sequenceId: 'darwin',
                layout: "full-image",
                image: {uri: 'https://upload.wikimedia.org/wikipedia/commons/9/94/IBM_7090_computer.jpg?utm_source=en.wikipedia.org&utm_campaign=imageinfo&utm_content=original'},
                imageAlt: 'Computador IBM 7090, máquina em que o programa Darwin era executado.',
                camera: {
                    desktop: {
                        scale: 1.2, focusX: 0, focusY: 0
                    },
                    mobile: {
                        scale: 2.8, focusX: 0, focusY: 0
                    }
                },
                text: 'Embora tenha durado apenas algumas semanas como passatempo entre engenheiros, o [[jogo-darwin|Darwin]] provou que códigos autônomos podiam competir por recursos, se multiplicar e sabotar outros programas dentro de um mesmo computador.',
                isBrazil: false
            },
            {
                id: '5',
                layout: "text-only",
                title: 'A Guerra Fria na computação',
                text: 'Enquanto as universidades exploravam os computadores, a Guerra Fria intensificou a espionagem eletrônica. Em 1952, o presidente americano Harry Truman criou em segredo a [[nsa|NSA]] (National Security Agency) para centralizar e dominar a inteligência de comunicações dos EUA.',
                isBrazil: false
            },
            {
                id: '5.1',
                sequenceId: 'crypto-ag',
                layout: "full-image",
                image: {uri: 'https://img2.bonhams.com/image?src=Images/live/2021-10/01/25052367-4-1.jpg'},
                imageAlt: 'Máquina de cifra Hagelin CX-52, vendida pela empresa suíça Crypto AG.',
                imageCaption: 'Hagelin CX-52, vendida pelo Crypto AG',
                text: 'Essa disputa teve reflexos diretos no Brasil. Na época, a Marinha brasileira possuía cerca de 60 máquinas de criptografia, e o Exército buscava comprar 500 novos equipamentos cifradores da empresa suíça [[crypto-ag|Crypto AG]], famosa pela neutralidade e confiabilidade de suas máquinas. No entanto, os Estados Unidos barraram a importação de componentes americanos necessários para a venda.',
                isBrazil: true
            },
            {
                id: '5.2',
                sequenceId: 'crypto-ag',
                layout: "full-image",
                image: {uri: 'https://img2.bonhams.com/image?src=Images/live/2021-10/01/25052367-4-1.jpg'},
                imageAlt: 'Máquina de cifra Hagelin CX-52, vendida pela empresa suíça Crypto AG.',
                camera: {
                    desktop: {
                        scale: 1.5, focusX: 0, focusY: 0
                    },
                    mobile: {
                        scale: 2.7, focusX: 0.04, focusY: 0
                    }
                },
                text: 'O que viria à tona décadas depois é que, em 1970, na Operação Rubicão, a CIA e a inteligência alemã compraram clandestinamente a [[crypto-ag|Crypto AG]], e passaram a vender máquinas com os algoritmos enfraquecidos de propósito para países, incluindo o Brasil, para espionar suas comunicações por décadas.',
                isBrazil: false
            },
            {
                id: '6',
                layout: "split",
                image: {uri: 'https://biblioteca.ibge.gov.br/visualizacao/fotografias/GEBIS%20-%20RJ/aei27998.jpg'},
                imageAlt: 'Mesa de controle do computador UNIVAC 1105, usado no censo brasileiro de 1960.',
                imageCaption: 'Mesa de controle UNIVAC-1105, usado  no censo de 1960',
                title: 'Os primeiros Mainframes no Brasil',
                text: 'Paralelamente às questões militares, a computação moderna começava a se estruturar, também, no Brasil. Entre o final dos anos 50 e o início dos anos 60, chegaram ao país os primeiros grandes [[mainframe|mainframes]], como o UNIVAC 1105 instalado no IBGE, e o IBM 1620 na USP.',
                isBrazil: true
            },
            {
                id: '6.1',
                layout: "text-only",
                title: 'SERPRO',
                text: 'Com a necessidade de digitalizar registros financeiros e tributários de milhões de cidadãos, o governo brasileiro criou, em 1964, o [[serpro|SERPRO]] (Serviço Federal de Processamento de Dados). Ele nasceu com o objetivo de manter a soberania e proteger o processamento de informações estratégicas do Estado, e inaugurou a preocupação com o sigilo fiscal eletrônico, o controle de acesso a banco de dados e a segurança da informação governamental.',
                isBrazil: true
            },
            {
                id: '7',
                layout: "split",
                image: {uri: 'https://upload.wikimedia.org/wikipedia/commons/d/d6/A_sketch_of_the_ARPANET_in_December_1969.png?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=original'},
                imageAlt: 'Rascunho à mão da ARPANET em dezembro de 1969, com os quatro primeiros nós da rede.',
                imageCaption: 'Rascunho da ARPANET em dezembro de 1969',
                year: '1969',
                title: 'ARPANET',
                text: 'No final da década de 60, os computadores deram o último passo que mudaria a segurança pra sempre: deixaram de ser unidades isoladas e passaram a se comunicar. Em outubro de 1969, foi estabelecida a primeira conexão da [[arpanet|ARPANET]], a rede experimental do Departamento de Defesa dos EUA que interligou quatro universidades, e que daria origem à internet moderna.',
                isBrazil: false
            },
            {
                id: '7.1',
                layout: "text-only",
                year: '1970',
                title: 'O Alerta de Willis Ware',
                text: 'Conectar máquinas à distância abriu uma caixa de Pandora. Em 1970, o cientista [[willis-ware|Willis Ware]] entregou ao governo americano um relatório pioneiro alertando que computadores em rede estavam vulneráveis a invasões remotas, roubo de dados em trânsito e falhas de controle de acesso.  Estava montado o palco para a década seguinte — quando os programas autorreplicantes sairiam da teoria e começariam a viajar pela rede.',
                isBrazil: false
            },
        ],
        sources: [
            {
                label: 'Self-replicating Machine — Wikipédia',
                url: 'https://en.wikipedia.org/wiki/Self-replicating_machine'
            },
            {
                label: 'Time-Sharing | IBM',
                url: 'https://www.ibm.com/history/time-sharing'
            },
            {
                label: 'Compatible Time-sharing System — Time Reshared',
                url: 'https://timereshared.com/ctss/'
            },
            {
                label: 'How Allan Scherr Hacked Around the First Computer Password — Slashdot',
                url: 'https://it.slashdot.org/story/12/01/28/024220/how-allan-scherr-hacked-around-the-first-computer-password'
            },
            {
                label: 'Retro Programming: Darwin: Celebrating 50 Years of Programming Games',
                url: 'http://www.retroprogramming.com/2011/07/darwin-celebrating-50-years-of.html'
            },
            {
                label: 'Itamaraty e Exército compraram da Crypto AG — Defesa Aérea e Naval',
                url: 'https://www.defesaaereanaval.com.br/ciberseguranca/itamaraty-e-exercito-compraram-da-crypto-ag'
            },
            {
                label: 'CIA teve acesso direto a dados sobre violações de ditaduras sul-americanas',
                url: 'https://www2.senado.leg.br/bdsf/bitstream/handle/id/603678/noticia.html?sequence=1&isAllowed=y'
            },
            {
                label: 'Em 150 anos, conheça a história que o Censo conta',
                url: 'https://agenciadenoticias.ibge.gov.br/agencia-noticias/2012-agencia-de-noticias/noticias/33495-em-150-anos-conheca-a-historia-que-o-censo-conta'
            },
            {
                label: 'Histórico | Centro de Tecnologia da Informação de São Paulo',
                url: 'https://cetisp.sti.usp.br/institucional/historico/'
            },
            {
                label: 'ARPANET: O nascimento da internet moderna — ESET',
                url: 'https://www.eset.com/blog/pt/we-live-science/arpanet-o-nascimento-da-internet-moderna/'
            },
            {
                label: 'Security Controls for Computer Systems',
                url: 'https://www.rand.org/pubs/reports/R609-1.html'
            },
        ]
    },
    '3': {
        sectionId: '3',
        code: 'SEÇÃO 03',
        period: '1970 – 1990',
        title: 'Expansão da Computação',
        introText: '',
        steps: []
    },
    '4': {
        sectionId: '4',
        code: 'SEÇÃO 04',
        period: '1990 – 2010',
        title: 'Internet e Conectividade',
        introText: '',
        steps: []
    },
    '5': {
        sectionId: '5',
        code: 'SEÇÃO 05',
        period: '2010 – Presente',
        title: 'Era Digital e Inteligência Artificial',
        introText: '',
        steps: []
    }
}