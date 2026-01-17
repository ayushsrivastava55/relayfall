import { motion } from "framer-motion";
import { useRef } from "react";

const features = [
  {
    number: "01",
    title: "Cross-Chain Collateral",
    description: "Use BTC, ETH, SOL, or any supported asset as collateral. No wrapping. No bridges. Just pure value.",
  },
  {
    number: "02",
    title: "Borrow USDCx on Stacks",
    description: "Access stable liquidity backed by Bitcoin's security. Low fees, instant settlement.",
  },
  {
    number: "03",
    title: "Dynamic Interest Rates",
    description: "Algorithmic rates that adjust based on utilization. Fair, transparent, and market-driven.",
  },
  {
    number: "04",
    title: "Bitcoin-Secured",
    description: "Built on Stacks, secured by Bitcoin's proof-of-work. The most decentralized lending protocol.",
  },
  {
    number: "05",
    title: "Liquidation Protection",
    description: "Advanced oracles and multi-chain monitoring ensure fair liquidations with minimal penalties.",
  },
];

export const FeaturesSection = () => {
  const containerRef = useRef(null);

  return (
    <section id="how" ref={containerRef} className="py-32">
      <div className="container mx-auto px-6">
        {features.map((feature, index) => (
          <motion.div
            key={feature.number}
            initial={{ opacity: 0, y: 60 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ 
              duration: 0.7, 
              delay: 0.1 * index,
              ease: [0.22, 1, 0.36, 1]
            }}
            className="py-12 border-b border-border group cursor-default"
          >
            <div className="flex flex-col md:flex-row md:items-start gap-6 md:gap-16">
              <motion.span 
                className="text-primary font-bold text-xl md:text-2xl min-w-[60px]"
                whileHover={{ scale: 1.1 }}
                transition={{ type: "spring", stiffness: 400 }}
              >
                {feature.number}
              </motion.span>
              <div className="flex-1">
                <h3 className="text-2xl md:text-4xl lg:text-5xl font-bold mb-6 transition-all duration-500 group-hover:text-gradient">
                  {feature.title}
                </h3>
                <p className="text-muted-foreground text-lg md:text-xl max-w-3xl leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
};
