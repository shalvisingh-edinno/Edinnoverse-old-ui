export interface Class8CircuitConnection {
  id: string;
  from: string;
  to: string;
}

export interface Class8CircuitAssemblyConfig {
  title: string;
  components: string[];
  connections: Class8CircuitConnection[];
}
