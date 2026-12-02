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
                text: 'Por volta de 100 a.C, o imperador romano Júlio César era conhecido por usar uma [[cifra-substituicao|cifra de substituição]] simples para transmitir mensagens ao generais do seu exército.',
                isBrazil: false
            },
            {
                id: '1.1',
                layout: 'full-image',
                image: require('@/assets/images/cifra_cesar.svg'),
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
                text: 'Na grade, cruzamos a coluna da letra com a linha da letra da senha:\n\n- 1ª letra: coluna "I" + linha "M" = "U"\n- 2ª letra: coluna "R" + linha "E" = "V"',
                isBrazil: false,
            },
            {
                id: '2.3',
                layout: "split",
                sequenceId: 'vigenere-tutorial',
                title: 'Como Cifrar',
                image: require('@/assets/images/vigenere-tutorial-completo.svg'),
                text: 'Também é possível usarmos as posições das letras no alfabeto para chegar nesse resultado.\n\nConsiderando A = 0, a posição da letra "I" é 8 e a posição da letra "M" é 12. Somando essas posições, obtemos 20. A letra na vigésima posição é "U".',
                isBrazil: false,
            },
            {
                id: '2.4',
                layout: "split",
                sequenceId: 'vigenere-tutorial',
                title: 'Como Cifrar: Resultado',
                image: {uri: 'https://upload.wikimedia.org/wikipedia/commons/9/9a/Vigen%C3%A8re_square_shading.svg'},
                camera: {scale: 1.0, focusX: 0, focusY: 0},
                text: 'Ao final, "ir para sul" se transforma em "uv xade aux". Repare no segredo: as duas letras "A" da palavra "para" viraram letras diferentes ("A" e "E"), embaralhando os padrões, diferente da cifra de César.',
                isBrazil: false,
            },
            {
                id: '2.5',
                layout: 'split',
                imagePosition: 'left',
                image: {uri: 'https://s2.glbimg.com/xLbZ_qMpUDRA35L6cxYbcnjqMOc=/e.glbimg.com/og/ed/f/original/2018/10/18/charles_babbage_1860.jpg'},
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
                imageCaption: 'Hagelin CX-52, vendida pelo Crypto AG',
                text: 'Essa disputa teve reflexos diretos no Brasil. Na época, a Marinha brasileira possuía cerca de 60 máquinas de criptografia, e o Exército buscava comprar 500 novos equipamentos cifradores da empresa suíça [[crypto-ag|Crypto AG]], famosa pela neutralidade e confiabilidade de suas máquinas. No entanto, os Estados Unidos barraram a importação de componentes americanos necessários para a venda.',
                isBrazil: true
            },
            {
                id: '5.2',
                sequenceId: 'crypto-ag',
                layout: "full-image",
                image: {uri: 'https://img2.bonhams.com/image?src=Images/live/2021-10/01/25052367-4-1.jpg'},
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
        coverImage: {uri: 'https://upload.wikimedia.org/wikipedia/commons/6/60/Disk_II.jpg?utm_source=en.wikipedia.org&utm_campaign=imageinfo&utm_content=original'},
        introText: 'Após a criação da ARPANET e do relatório Ware, a computação entrou em uma fase de expansão acelerada: os computadores diminuíram de tamanho graças aos microprocessadores, se tornaram acessíveis em escritórios e residências e passaram a trocar informações por disquetes e linhas telefônicas.',
        extraText: 'Essa popularização trouxe uma consequência inevitável: os experimentos teóricos de autorreplicação saíram apenas da teoria e se transformaram nos primeiros vírus e worms da história.',
        steps: [
            {
                id: '1',
                sequenceId: 'creeper',
                layout: 'split',
                image: {uri: 'https://upload.wikimedia.org/wikipedia/commons/e/eb/CreeperWorm.jpg?utm_source=en.wikipedia.org&utm_campaign=imageinfo&utm_content=original'},
                imagePosition: "right",
                imageCaption: 'Print de uma simulação do Creeper',
                year: '1971',
                title: 'O primeiro worm',
                text: 'Em 1971, a previsão de [[john-von-neumann|Von Neumann]] se tornou realidade na [[arpanet|ARPANET]]. O engenheiro Bob Thomas criou o Creeper, um programa experimental feito para testar se um aplicativo conseguia se mover de um computador para outro através da rede. Ele não causava danos e nem apagava os arquivos, apenas saltava entre [[mainframe|mainframes]] PDP-10 exibindo a mensagem "I\'M THE CREEPER: CATCH ME IF YOU CAN".',
                isBrazil: false
            },
            {
                id: '1.1',
                sequenceId: 'creeper',
                layout: 'split',
                image: {uri: 'https://www.thetrentonline.com/wp-content/uploads/2016/03/Ray-Tomlinson-The-Trent.jpg'},
                imageFit: "cover",
                imageCaption: 'Ray Tomlinson, inventor do Reaper',
                text: 'Por causa disso, [[ray-tomlinson|Ray Tomlinson]] criou o Reaper, um segundo programa que também viajava pela [[arpanet|ARPANET]] e cujo único objetivo era rastrear e apagar as cópias do Creeper nas máquinas. Dessa forma, nasciam ali o primeiro [[worm|worm]] e o primeiro antivírus da história.',
                isBrazil: false
            },
            {
                id: '2',
                sequenceId: 'cripto',
                layout: 'split',
                image: {uri: 'https://www.researchgate.net/profile/Edward-Ordonez-2/publication/266912212/figure/fig4/AS:669474046889985@1536626459107/Figura-14-Modelo-simetrico-e-assimetrico-de-criptografia.jpg'},
                imagePosition: "left",
                imageCaption: 'Diagrama de criptografia usando chave simétrica e assimétrica',
                imageFit: "contain",
                title: 'Criptografia de chave pública',
                text: 'Enquanto os programas começavam a circular na rede acadêmica, a criptografia enfrentava um gargalo que já existia desde a época de Júlio César: a [[criptografia-simetrica|criptografia simétrica]]. Para duas pessoas trocarem mensagens secretas, elas precisariam ter a mesma chave, o que era inviável em uma rede mundial onde milhões precisariam conversar com segurança.',
                isBrazil: false
            },
            {
                id: '2.1',
                sequenceId: 'cripto',
                layout: 'split',
                image: {uri: 'https://i.pinimg.com/736x/85/c0/4a/85c04a7f0c52c7d1e55f4a448db5e38a.jpg'},
                imagePosition: "left",
                imageCaption: 'Ron Rivest, Adi Shamir e Leonard Adleman',
                text: 'Em 1976, os pesquisadores Whitfield Diffie e Martin Hellman publicaram o conceito de [[criptografia-assimetrica|criptografia de chave pública (assimétrica)]] para resolver esse problema. No ano seguinte, em 1977, Ron Rivest, Adi Shamir e [[leonard-adleman|Leonard Adleman]] criaram o algoritmo [[rsa|RSA]]. A ideia era de que cada usuário teria duas chaves matematicamente ligadas: uma chave pública, que qualquer pessoa poderia usar para cifrar uma mensagem, e uma chave privada, que ficava guardada pelo dono em um lugar seguro para decifrar o conteúdo. A criação desse algoritmo tornou possível tudo que conhecemos hoje como comércio eletrônico, certificados digitais e navegação segura.',
                isBrazil: false
            },
            {
                id: '2.2',
                layout: "text-only",
                year: '1982',
                title: 'CEPESC',
                text: 'Enquanto a criptografia civil avançava com o [[rsa|RSA]] e os EUA espionavam as comunicações estrangeiras com a [[crypto-ag|Crypto AG]], o Brasil buscou desenvolver sua própria tecnologia de sigilo. Em 1982, o governo brasileiro criou o [[cepesc|Centro de Pesquisa e Desenvolvimento para a Segurança das Comunicações (CEPESC)]], ligado primeiro ao Serviço Nacional de Informações e posteriormente integrado à ABIN. O CEPESC nasceu com a missão de projetar algoritmos criptográficos e equipamentos nacionais independentes, garantindo que mensagens diplomáticas e militares brasileiras não dependessem de hardware estrangeiro potencialmente comprometido.',
                isBrazil: true
            },
            {
                id: '3',
                layout: "text-only",
                year: '1983',
                title: 'O batismo',
                text: 'Até o início dos anos 80, programas autorreplicantes existiam, mas ainda não tinham um nome de verdade. Isso mudou em novembro de 1983, quando o estudante de doutorado Fred Cohen demonstrou um programa capaz de se esconder dentro de outros softwares legítimos e se multiplicar.\n\nSeu orientador, [[leonard-adleman|Leonard Adleman]] — o mesmo pesquisador que ajudou a criar o [[rsa|RSA]] —, sugeriu chamá-lo de [[virus-computador|vírus de computador]] por causa da semelhança com os vírus biológicos que sequestram uma célula hospedeira para poderem se reproduzir. Em 1984, Cohen publicou o primeiro artigo científico definindo formalmente o conceito e provando matematicamente que nenhum programa é capaz de detectar todos os vírus possíveis.',
                isBrazil: false
            },
            {
                id: '4',
                layout: 'full-image',
                image: {uri: 'https://static0.makeuseofimages.com/wordpress/wp-content/uploads/2022/09/muo-tech-explained-floppy-disks.jpg'},
                imageCaption: 'Disquetes',
                title: 'Os vírus em computadores pessoais',
                text: 'Nos anos 1980, com o sucesso do Apple II e do IBM PC, a computação se tornou doméstica. Na época, a internet ainda era restrita a alguns ambientes, então o principal meio de troca de arquivos entre os usuários eram os [[disquete|disquetes]], e foi por meio deles que os primeiros vírus de computador se espalharam.',
                isBrazil: false
            },
            {
                id: '4.1',
                sequenceId: 'galeria-virus',
                layout: "split",
                image: {uri: 'https://www.quickheal.com/blogs/wp-content/uploads/2013/01/Elk-Cloner.gif'},
                imageCaption: 'Screenshot do Elk Cloner',
                year: '1982',
                title: 'Elk Cloner',
                text: 'Um ano antes mesmo do batismo oficial do termo, em 1982, o estudante de 15 anos Rich Skrenta criou o Elk Cloner como uma brincadeira. Ele infectava o [[setor-boot|setor de inicialização]] de [[disquete|disquetes]] do Apple II e, a cada 50 vezes que o computador era ligado, exibia um pequeno poema na tela.',
                isBrazil: false
            },
            {
                id: '4.2',
                sequenceId: 'galeria-virus',
                layout: "split",
                image: {uri: 'https://ichef.bbci.co.uk/images/ic/1200x675/p0g1dj8p.jpg'},
                imageFit: 'cover',
                imageCaption: 'Screenshot do setor de boot de um disquete infectado com o Brain',
                year: '1986',
                title: 'Brain',
                text: 'Considerado o primeiro vírus para o [[ms-dos|MS-DOS]], o Brain foi criado no Paquistão pelos irmãos Basit e Amjad Farooq Alvi. O objetivo inicial deles era rastrear cópias piratas de um software que eles próprios tinham desenvolvido, gravando o endereço e o telefone da loja deles no [[setor-boot|setor de boot]] dos [[disquete|disquetes]] copiados.',
                isBrazil: false
            },
            {
                id: '4.3',
                sequenceId: 'galeria-virus',
                layout: "split",
                image: {uri: 'https://upload.wikimedia.org/wikipedia/commons/3/33/Cascade_Computervirus_Payload.gif?utm_source=de.wikipedia.org&utm_campaign=parser&utm_content=thumbnail_unscaled'},
                imageCaption: 'Cascade sendo executado',
                imageFit: 'cover',
                year: '1987',
                title: 'Cascade',
                text: 'Ainda na era do [[ms-dos|MS-DOS]], surgiram vírus que começaram a explorar diretamente o hardware de vídeo. O Cascade ficou famoso pelo bug visual que causava nos computadores: ao ser ativado, ele fazia as letras e caracteres do terminal se soltarem e caírem fisicamente na tela, até se acumularem no rodapé. Inofensivo e com efeito puramente visual, ele representa a fase em que os [[malware|malwares]] eram feitos apenas como demonstração de habilidade, sem foco em roubo ou prejuízo financeiro.',
                isBrazil: false
            },
            {
                id: '4.4',
                sequenceId: 'galeria-virus',
                layout: "split",
                image: {uri: 'https://media.wired.com/photos/5b44ff033808c83da3503c85/master/w_2048%2Cc_limit/pingpong.gif'},
                imageCaption: 'Ping-Pong sendo executado',
                imageFit: 'cover',
                year: '1988',
                title: 'Ping-Pong',
                text: 'Descoberto em março de 1988, na Itália, o Ping-Pong era um vírus de [[setor-boot|setor de boot]] do [[ms-dos|MS-DOS]] que exibia uma pequena bolinha quicando pelas bordas da tela, batendo no texto e apagando caracteres pelo caminho.',
                isBrazil: false
            },
            {
                id: '5',
                layout: "split",
                image: {uri: 'https://forum.fiozera.com.br/uploads/default/original/1X/21c70f43388af47e906da7a1dbbca241b8c0e724.jpg'},
                imagePosition: "left",
                imageCaption: 'Prologica CP-500, um dos primeiros computadores pessoais do Brasil',
                year: 'ANOS 1980',
                title: 'Os vírus no Brasil',
                text: 'No Brasil, em pleno período da [[reserva-mercado|Reserva de Mercado]] de informática, o compartilhamento de [[disquete|disquetes]] piratas em empresas, universidades e clubes de usuários fez com que vírus como o Brain, o Cascade e o próprio Ping-Pong se espalhassem rapidamente. Como não havia internet comercial nem atualizações, os brasileiros precisavam criar formas artesanais de limpar os computadores infectados.',
                isBrazil: true
            },
            {
                id: '6',
                sequenceId: '414s',
                layout: "full-image",
                image: {uri: "https://i.redd.it/p58tx4lyfoib1.jpg"},
                year: '1983',
                title: 'WarGames e os 414s',
                text: 'Em 1983, com o lançamento do filme WarGames, em que um adolescente invade por acidente um supercomputador militar americano achando que estava jogando um simulador e quase inicia uma guerra nuclear, a figura do hacker se popularizou.',
                isBrazil: false
            },
            {
                id: '6.1',
                sequenceId: '414s',
                layout: "full-image",
                image: {uri: "https://i.redd.it/p58tx4lyfoib1.jpg"},
                camera: {scale: 1.35, focusX: 0, focusY: -0.1},
                text: 'Poucos meses após a estreia do filme, veio à tona o caso de um grupo de jovens de Milwaukee, nos EUA, chamado The 414s, que usou modems domésticos para invadir dezenas de sistemas importantes, como o Laboratório Nacional de Los Alamos e o hospital Memorial Sloan Kettering. O presidente Ronald Reagan ficou tão alarmado após assistir ao filme e saber da invasão dos 414s que impulsionou a criação da primeira lei federal americana contra crimes cibernéticos, a [[cfaa|Computer Fraud and Abuse Act (CFAA)]], em 1986.',
                isBrazil: false
            },
            {
                id: '7',
                sequenceId: 'morris-worm',
                layout: "full-image",
                image: {uri: 'https://www.cyberdelianyc.com/images/morris-worm-source-code-floppy-disk-computer-history-museum-intel-free-press-2013oct25-cyberdelianyc.jpg'},
                year: '1988',
                title: 'Morris Worm',
                text: 'Em 2 de novembro de 1988, a confiança entre os pesquisadores na segurança da internet acabou. O estudante de pós-graduação da Universidade de Cornell, [[robert-tappan-morris|Robert Tappan Morris]] — filho de Robert Morris, um dos criadores do jogo [[jogo-darwin|Darwin]] —, lançou o Morris Worm, um programa cuja intenção original era contar quantos computadores estavam conectados à rede na época.',
                isBrazil: false
            },
            {
                id: '7.1',
                sequenceId: 'morris-worm',
                layout: "full-image",
                image: {uri: 'https://www.cyberdelianyc.com/images/morris-worm-source-code-floppy-disk-computer-history-museum-intel-free-press-2013oct25-cyberdelianyc.jpg'},
                camera: {scale: 1.3, focusX: -0.3, focusY: 0},
                text: 'Apesar disso, devido a um erro na lógica da programação, o [[worm|worm]] não verificava se uma máquina já estava infectada antes de tentar invadi-la novamente, e, por causa disso, os computadores recebiam dezenas de cópias do programa ao mesmo tempo, o que esgotava a memória e os travava completamente. Em poucas horas, cerca de 10% de toda a internet da época (o equivalente a 6.000 computadores) ficou fora do ar.',
                isBrazil: false
            },
            {
                id: '7.2',
                layout: "text-only",
                text: 'O impacto do Morris Worm foi tão grande que levou à criação do [[cert|CERT (Computer Emergency Response Team)]], o primeiro centro mundial dedicado apenas a responder incidentes cibernéticos. Além disso, [[robert-tappan-morris|Robert Morris]] também foi o primeiro condenado pela [[cfaa|lei de fraude e abuso computacional dos EUA]].',
                isBrazil: false
            },
            {
                id: '8',
                layout: "split",
                image: {uri: 'https://www.rnp.br/wp-content/uploads/2024/08/Rede-Ip-1992.jpg'},
                imageCaption: 'Um dos primeiros mapas de conexão do Brasil, em 1992.',
                year: '1988 – 1989',
                title: 'Internet no Brasil',
                text: 'No final da década, o Brasil começou a se conectar às redes internacionais. Em setembro de 1988, o Laboratório Nacional de Computação Científica (LNCC), no Rio de Janeiro, estabeleceu a primeira conexão brasileira à rede acadêmica [[bitnet|BITNET]], seguido pouco depois pela FAPESP, em São Paulo, e pela criação da [[rnp|RNP (Rede Nacional de Ensino e Pesquisa)]] em 1989. Com o país finalmente ligado à infraestrutura global de dados, o Brasil entrava na década de 90 pronto para a chegada da internet comercial e dos desafios de segurança em escala global.',
                isBrazil: true
            },
        ],
        sources: [
            {
                label: 'Creeper: como funcionava o primeiro vírus de computador da história',
                url: 'https://www.techtudo.com.br/noticias/2025/06/creeper-como-funcionava-o-primeiro-virus-de-computador-da-historia-edsoftwares.ghtml'
            },
            {
                label: 'A história da criptografia | IBM',
                url: 'https://www.ibm.com/br-pt/think/topics/cryptography-history'
            },
            {
                label: 'Tecnologia | Gov.br',
                url: 'https://www.gov.br/abin/pt-br/assuntos/tecnologia'
            },
            {
                label: 'Len Adleman fala sobre como surgiu o termo “vírus de computador”',
                url: 'https://www.welivesecurity.com/br/2017/11/01/len-adleman-como-surgiu-virus-de-computador/'
            },
            {
                label: 'Elk Cloner — Wikipédia”',
                url: 'https://en.wikipedia.org/wiki/Elk_Cloner'
            },
            {
                label: 'Brain (Computer Virus) — Wikipédia”',
                url: 'https://en.wikipedia.org/wiki/Brain_(computer_virus)'
            },
            {
                label: 'Cascade (Computer Virus) — Wikipédia”',
                url: 'https://en.wikipedia.org/wiki/Cascade_(computer_virus)'
            },
            {
                label: 'Ping-Pong (Computer Virus) — Wikipédia”',
                url: 'https://en.wikipedia.org/wiki/Ping-Pong_(computer_virus)'
            },
            {
                label: 'A Reserva de Mercado de Informática no Brasil e seus Resultados | AKRÓPOLIS - Revista de Ciências Humanas da UNIPAR',
                url: 'https://revistas.unipar.br/index.php/akropolis/article/view/1694'
            },
            {
                label: '‘WarGames’ and Cybersecurity’s Debt to a Hollywood Hack - The New York Times',
                url: 'https://www.nytimes.com/2016/02/21/movies/wargames-and-cybersecuritys-debt-to-a-hollywood-hack.html'
            },
            {
                label: 'The Story of the 414s: The Milwaukee Teenagers Who Became Hacking Pioneers | Discover Magazine',
                url: 'https://www.discovermagazine.com/the-story-of-the-414s-the-milwaukee-teenagers-who-became-hacking-pioneers-41882'
            },
            {
                label: 'Morris: o primeiro worm da história | ESET',
                url: 'https://www.eset.com/br/blog/cultura/morris-o-primeiro-worm-da-historia/?srsltid=AY6E960Nu3Tg5Jy7XJGuuXU3fn0oEfg9fyN3pcSGZ6lF3uYnjOEvBxSW'
            },
            {
                label: 'Nossa História | RNP',
                url: 'https://rnp.br/sobre-nos/nossa-historia/'
            },
        ]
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