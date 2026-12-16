export interface Class9CircuitConnection {
  id: string;
  from: string;
  to: string;
}

export interface Class9CircuitAssemblyConfig {
  title: string;
  components: string[];
  connections: Class9CircuitConnection[];
}
