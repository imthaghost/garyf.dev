export type Role = { logo: string; alt: string; dates: string; title: string; org: string; points?: string[] };

export const EXPERIENCE: Role[] = [
  {
    logo: '/images/logo-pryon.svg',
    alt: 'Pryon',
    dates: '2023-12 → now',
    title: 'Software engineer, backend',
    org: 'Pryon',
    points: [
      'Designed and built a diagnostic service in Go with supporting Python automation, integrated with Prometheus and Alertmanager to simplify monitoring setup',
      'Migrated Yugabyte schema management to golang-migrate',
      'Implemented a gRPC API for internal error code reporting that updates in real time and serves over 1,000 queries a day',
      'Added Prometheus-compatible REST endpoints so error codes can be monitored in on-prem and air-gapped environments',
    ],
  },
  {
    logo: '/images/logo-hashicorp.svg',
    alt: 'HashiCorp',
    dates: '2021-09 → 2023-12',
    title: 'Software engineer, distributed systems',
    org: 'HashiCorp Vault',
    points: [
      'Led the first Vault GitHub plugin, generating over $1M in revenue and expanding the company’s product offerings',
      'Implemented database multiplexing in Go, improving efficiency by 50%+ and scalability across multiple plugins',
      'Identified and remedied critical SQL vulnerabilities, significantly improving database security',
      'Developed Kubernetes operators in Go, using custom resources to orchestrate the containerized F5 proxy',
    ],
  },
  {
    logo: '/images/logo-twitch.svg',
    alt: 'Twitch',
    dates: '2021-05 → 2021-09',
    title: 'Software engineer intern',
    org: 'Twitch',
    points: [
      'Optimized the EC2 metadata microservice, reducing build and compile time by 20–25%',
      'Designed and developed a video application management system to remove legacy remote execution functions',
      'Developed and exposed a Go HTTP/gRPC microservice for EC2 server management',
      'Migrated the Go video application metric system to CloudWatch for better monitoring and alerting',
    ],
  },
  {
    logo: '/images/logo-paysplit.svg',
    alt: 'PaySplit',
    dates: '2020-11 → 2021-05',
    title: 'Software engineer, backend',
    org: 'PaySplit · startup',
    points: [
      'Rewrote the TypeScript server for a payment sharing app in Go, making it 5× faster, and ran its AWS infrastructure and deployments',
    ],
  },
  {
    logo: '/images/logo-bitski.svg',
    alt: 'Bitski',
    dates: '2020-11 → 2021-02',
    title: 'Software engineer, backend',
    org: 'Bitski · startup',
    points: [
      'Worked with the CTO on the Rust backend: a REST API for NFT transactions, an HSM SDK for users’ crypto wallets, and 500ms off data retrieval with a distributed SQL database',
    ],
  },
  {
    logo: '/images/logo-zleague.svg',
    alt: 'ZLeague',
    dates: '2020-08 → 2020-11',
    title: 'Lead backend engineer',
    org: 'ZLeague · startup',
    points: [
      'Led the team that built $12M Call of Duty tournament software in Go, scaled to over 500k connections and 290k requests a day',
    ],
  },
];

export const EDUCATION: Role[] = [
  {
    logo: '/images/dominican.gif',
    alt: 'Dominican University of California',
    dates: '2021-08',
    title: 'B.S. Computer Science',
    org: 'Dominican University of California',
  },
];
