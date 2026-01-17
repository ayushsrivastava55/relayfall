import { motion } from "framer-motion";

const useCases = [
  {
    category: "DEFI",
    title: "Leverage without selling",
    description: "Use your BTC or ETH as collateral to borrow USDCx. Maintain exposure to your assets while accessing liquidity for other DeFi opportunities.",
  },
  {
    category: "TRADING",
    title: "Cross-chain arbitrage",
    description: "Access capital across multiple chains without moving assets. Capture opportunities wherever they appear in the multi-chain ecosystem.",
  },
  {
    category: "YIELD",
    title: "Recursive strategies",
    description: "Supply USDCx, borrow against it, and redeploy. Build sophisticated yield strategies powered by cross-chain collateral.",
  },
];

export const UseCasesSection = () => {
  return (
    <section className="py-40 bg-card" id="chains">
      <div className="container mx-auto px-6">
        <motion.span
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-muted-foreground text-sm uppercase tracking-[0.3em] mb-6 block font-medium"
        >
          Use Cases
        </motion.span>

        <div className="mb-20">
          {["What", "builders", "are already", "powering with", "StackLend."].map((line, index) => (
            <div key={index} className="overflow-hidden">
              <motion.h2
                initial={{ y: 60, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ 
                  duration: 0.6, 
                  delay: 0.1 * index,
                  ease: [0.22, 1, 0.36, 1]
                }}
                className="text-4xl md:text-6xl lg:text-7xl font-bold leading-[1.05]"
              >
                {line}
              </motion.h2>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {useCases.map((useCase, index) => (
            <motion.div
              key={useCase.category}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ 
                duration: 0.6, 
                delay: 0.2 + index * 0.15,
                ease: [0.22, 1, 0.36, 1]
              }}
              whileHover={{ y: -8, borderColor: "hsl(330, 86%, 65%)" }}
              className="bg-background border border-border p-8 md:p-10 group transition-all duration-500"
            >
              <span className="text-primary text-xs uppercase tracking-[0.3em] font-bold">
                {useCase.category}
              </span>
              <h3 className="text-2xl md:text-3xl font-bold mt-6 mb-6 transition-all duration-500 group-hover:text-gradient">
                {useCase.title}
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                {useCase.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
